import { NextResponse } from "next/server";
import pool from "@/lib/db";
import { requireCoordinator } from "@/lib/auth";
import { deriveFillState, hasShiftEnded } from "@/lib/shift-utils";
import { recordHistoryEvent } from "@/lib/history";

export async function POST(request, { params }) {
  const { user, response } = await requireCoordinator();
  if (response) return response;

  const { id } = await params;
  const shiftId = Number(id);
  if (!Number.isInteger(shiftId) || shiftId <= 0) {
    return NextResponse.json({ error: "Invalid shift ID" }, { status: 400 });
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const existingResult = await client.query(
      `SELECT id,
              TO_CHAR(shift_date, 'YYYY-MM-DD') AS shift_date,
              TO_CHAR(start_time, 'HH24:MI') AS start_time,
              duration_minutes,
              required_headcount,
              is_closed
       FROM shifts
       WHERE id = $1
       FOR UPDATE`,
      [shiftId]
    );

    const existing = existingResult.rows[0];
    if (!existing) {
      await client.query("ROLLBACK");
      return NextResponse.json({ error: "Shift not found" }, { status: 404 });
    }
    if (existing.is_closed) {
      await client.query("ROLLBACK");
      return NextResponse.json(
        { error: "Shift is already closed" },
        { status: 400 }
      );
    }
    if (!hasShiftEnded(existing)) {
      await client.query("ROLLBACK");
      return NextResponse.json(
        { error: "Cannot close a shift before its scheduled time has passed" },
        { status: 400 }
      );
    }

    const countResult = await client.query(
      `SELECT COUNT(*)::int AS count FROM signups WHERE shift_id = $1`,
      [shiftId]
    );
    const oldState = deriveFillState({
      signupCount: countResult.rows[0].count,
      requiredHeadcount: existing.required_headcount,
      isClosed: false,
    });

    const updated = await client.query(
      `UPDATE shifts
       SET is_closed = TRUE, closed_at = NOW()
       WHERE id = $1
       RETURNING id,
                 program_id,
                 TO_CHAR(shift_date, 'YYYY-MM-DD') AS shift_date,
                 TO_CHAR(start_time, 'HH24:MI') AS start_time,
                 duration_minutes,
                 location,
                 required_headcount,
                 is_closed,
                 closed_at`,
      [shiftId]
    );

    await recordHistoryEvent(client, {
      shiftId,
      eventType: "fill_state_change",
      actorId: user.id,
      oldState,
      newState: "Closed",
    });

    await client.query("COMMIT");

    return NextResponse.json({
      shift: {
        ...updated.rows[0],
        fill_state: "Closed",
      },
    });
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Failed to close shift:", error.message);
    return NextResponse.json({ error: "Could not close shift" }, { status: 500 });
  } finally {
    client.release();
  }
}
