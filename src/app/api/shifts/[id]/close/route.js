import { NextResponse } from "next/server";
import pool from "@/lib/db";
import { requireCoordinator } from "@/lib/auth";
import { hasShiftEnded } from "@/lib/shift-utils";

export async function POST(request, { params }) {
  const { response } = await requireCoordinator();
  if (response) return response;

  const { id } = await params;
  const shiftId = Number(id);
  if (!Number.isInteger(shiftId) || shiftId <= 0) {
    return NextResponse.json({ error: "Invalid shift ID" }, { status: 400 });
  }

  try {
    const existingResult = await pool.query(
      `SELECT id,
              TO_CHAR(shift_date, 'YYYY-MM-DD') AS shift_date,
              TO_CHAR(start_time, 'HH24:MI') AS start_time,
              duration_minutes,
              is_closed
       FROM shifts
       WHERE id = $1`,
      [shiftId]
    );

    const existing = existingResult.rows[0];
    if (!existing) {
      return NextResponse.json({ error: "Shift not found" }, { status: 404 });
    }
    if (existing.is_closed) {
      return NextResponse.json(
        { error: "Shift is already closed" },
        { status: 400 }
      );
    }
    if (!hasShiftEnded(existing)) {
      return NextResponse.json(
        { error: "Cannot close a shift before its scheduled time has passed" },
        { status: 400 }
      );
    }

    const updated = await pool.query(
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

    return NextResponse.json({
      shift: {
        ...updated.rows[0],
        fill_state: "Closed",
      },
    });
  } catch (error) {
    console.error("Failed to close shift:", error.message);
    return NextResponse.json({ error: "Could not close shift" }, { status: 500 });
  }
}
