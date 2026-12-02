import { NextResponse } from "next/server";
import pool from "@/lib/db";
import { requireCoordinator } from "@/lib/auth";
import { deriveFillState, validateShiftInput } from "@/lib/shift-utils";

export async function PATCH(request, { params }) {
  const { response } = await requireCoordinator();
  if (response) return response;

  const { id } = await params;
  const shiftId = Number(id);
  if (!Number.isInteger(shiftId) || shiftId <= 0) {
    return NextResponse.json({ error: "Invalid shift ID" }, { status: 400 });
  }

  try {
    const existingResult = await pool.query(
      `SELECT id, is_closed FROM shifts WHERE id = $1`,
      [shiftId]
    );
    const existing = existingResult.rows[0];
    if (!existing) {
      return NextResponse.json({ error: "Shift not found" }, { status: 404 });
    }
    if (existing.is_closed) {
      return NextResponse.json(
        { error: "Closed shifts cannot be edited" },
        { status: 400 }
      );
    }

    const body = await request.json();
    const validation = validateShiftInput(body);
    if (!validation.ok) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    const { shiftDate, startTime, durationMinutes, location, requiredHeadcount } =
      validation.values;

    const result = await pool.query(
      `UPDATE shifts
       SET shift_date = $1,
           start_time = $2,
           duration_minutes = $3,
           location = $4,
           required_headcount = $5
       WHERE id = $6
       RETURNING id,
                 program_id,
                 TO_CHAR(shift_date, 'YYYY-MM-DD') AS shift_date,
                 TO_CHAR(start_time, 'HH24:MI') AS start_time,
                 duration_minutes,
                 location,
                 required_headcount,
                 is_closed,
                 closed_at`,
      [shiftDate, startTime, durationMinutes, location, requiredHeadcount, shiftId]
    );

    const row = result.rows[0];
    return NextResponse.json({
      shift: {
        ...row,
        signup_count: 0,
        fill_state: deriveFillState({
          signupCount: 0,
          requiredHeadcount: row.required_headcount,
          isClosed: row.is_closed,
        }),
      },
    });
  } catch (error) {
    console.error("Failed to update shift:", error.message);
    return NextResponse.json({ error: "Could not update shift" }, { status: 500 });
  }
}

export async function DELETE(request, { params }) {
  const { response } = await requireCoordinator();
  if (response) return response;

  const { id } = await params;
  const shiftId = Number(id);
  if (!Number.isInteger(shiftId) || shiftId <= 0) {
    return NextResponse.json({ error: "Invalid shift ID" }, { status: 400 });
  }

  try {
    const result = await pool.query(`DELETE FROM shifts WHERE id = $1`, [shiftId]);
    if (result.rowCount === 0) {
      return NextResponse.json({ error: "Shift not found" }, { status: 404 });
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Failed to delete shift:", error.message);
    return NextResponse.json({ error: "Could not delete shift" }, { status: 500 });
  }
}
