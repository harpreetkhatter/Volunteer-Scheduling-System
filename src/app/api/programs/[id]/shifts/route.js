import { NextResponse } from "next/server";
import pool from "@/lib/db";
import { requireAuth, requireCoordinator } from "@/lib/auth";
import { deriveFillState, validateShiftInput } from "@/lib/shift-utils";
import { recordHistoryEvent } from "@/lib/history";

export async function GET(request, { params }) {
  const { user, response } = await requireAuth();
  if (response) return response;

  const { id } = await params;
  const programId = Number(id);
  if (!Number.isInteger(programId) || programId <= 0) {
    return NextResponse.json({ error: "Invalid program ID" }, { status: 400 });
  }

  try {
    const programResult = await pool.query(
      `SELECT id, is_archived FROM programs WHERE id = $1`,
      [programId]
    );
    const program = programResult.rows[0];
    if (!program) {
      return NextResponse.json({ error: "Program not found" }, { status: 404 });
    }

    if (user.role === "volunteer") {
      if (program.is_archived) {
        return NextResponse.json({ error: "Program not found" }, { status: 404 });
      }
      const memberCheck = await pool.query(
        `SELECT 1 FROM program_memberships
         WHERE program_id = $1 AND volunteer_id = $2`,
        [programId, user.id]
      );
      if (memberCheck.rowCount === 0) {
        return NextResponse.json(
          { error: "You do not belong to this program" },
          { status: 403 }
        );
      }
    }

    const result = await pool.query(
      `SELECT s.id,
              s.program_id,
              TO_CHAR(s.shift_date, 'YYYY-MM-DD') AS shift_date,
              TO_CHAR(s.start_time, 'HH24:MI') AS start_time,
              s.duration_minutes,
              s.location,
              s.required_headcount,
              s.is_closed,
              s.closed_at,
              COUNT(su.id)::int AS signup_count,
              COALESCE(
                JSON_AGG(
                  JSON_BUILD_OBJECT('volunteer_id', u.id, 'name', u.name)
                  ORDER BY u.name ASC
                ) FILTER (WHERE su.id IS NOT NULL),
                '[]'::json
              ) AS signups
       FROM shifts s
       LEFT JOIN signups su ON su.shift_id = s.id
       LEFT JOIN users u ON u.id = su.volunteer_id
       WHERE s.program_id = $1
       GROUP BY s.id
       ORDER BY s.shift_date ASC, s.start_time ASC`,
      [programId]
    );

    const shifts = result.rows.map((row) => ({
      ...row,
      fill_state: deriveFillState({
        signupCount: row.signup_count,
        requiredHeadcount: row.required_headcount,
        isClosed: row.is_closed,
      }),
    }));

    return NextResponse.json({ shifts });
  } catch (error) {
    console.error("Failed to list program shifts:", error.message);
    return NextResponse.json({ error: "Could not load shifts" }, { status: 500 });
  }
}

export async function POST(request, { params }) {
  const { user, response } = await requireCoordinator();
  if (response) return response;

  const { id } = await params;
  const programId = Number(id);
  if (!Number.isInteger(programId) || programId <= 0) {
    return NextResponse.json({ error: "Invalid program ID" }, { status: 400 });
  }

  try {
    const programCheck = await pool.query(
      `SELECT id FROM programs WHERE id = $1`,
      [programId]
    );
    if (programCheck.rowCount === 0) {
      return NextResponse.json({ error: "Program not found" }, { status: 404 });
    }

    const body = await request.json();
    const validation = validateShiftInput(body);
    if (!validation.ok) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    const { shiftDate, startTime, durationMinutes, location, requiredHeadcount } =
      validation.values;

    const result = await pool.query(
      `INSERT INTO shifts (
         program_id, shift_date, start_time, duration_minutes, location, required_headcount, created_by
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id,
                 program_id,
                 TO_CHAR(shift_date, 'YYYY-MM-DD') AS shift_date,
                 TO_CHAR(start_time, 'HH24:MI') AS start_time,
                 duration_minutes,
                 location,
                 required_headcount,
                 is_closed,
                 closed_at`,
      [
        programId,
        shiftDate,
        startTime,
        durationMinutes,
        location,
        requiredHeadcount,
        user.id,
      ]
    );

    const createdShift = result.rows[0];
    await recordHistoryEvent(pool, {
      shiftId: createdShift.id,
      eventType: "created",
      actorId: user.id,
    });

    const shift = {
      ...createdShift,
      signup_count: 0,
      fill_state: "Open",
    };

    return NextResponse.json({ shift }, { status: 201 });
  } catch (error) {
    console.error("Failed to create shift:", error.message);
    return NextResponse.json({ error: "Could not create shift" }, { status: 500 });
  }
}
