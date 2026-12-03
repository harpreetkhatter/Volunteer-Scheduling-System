import { NextResponse } from "next/server";
import pool from "@/lib/db";
import { requireAuth } from "@/lib/auth";
import { deriveFillState, shiftsOverlap } from "@/lib/shift-utils";
import { recordHistoryEvent } from "@/lib/history";

export async function POST(request, { params }) {
  const { user, response } = await requireAuth();
  if (response) return response;

  const { id } = await params;
  const shiftId = Number(id);
  if (!Number.isInteger(shiftId) || shiftId <= 0) {
    return NextResponse.json({ error: "Invalid shift ID" }, { status: 400 });
  }

  let body = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }

  let volunteerId = user.id;
  if (user.role === "volunteer") {
    if (body.volunteerId !== undefined && Number(body.volunteerId) !== user.id) {
      return NextResponse.json(
        { error: "Volunteers cannot sign up on behalf of another volunteer" },
        { status: 403 }
      );
    }
  } else if (user.role === "coordinator") {
    volunteerId = Number(body.volunteerId);
    if (!Number.isInteger(volunteerId) || volunteerId <= 0) {
      return NextResponse.json(
        { error: "Valid volunteerId is required" },
        { status: 400 }
      );
    }
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    if (user.role === "coordinator") {
      const volResult = await client.query(
        `SELECT id, role FROM users WHERE id = $1`,
        [volunteerId]
      );
      if (volResult.rowCount === 0) {
        await client.query("ROLLBACK");
        return NextResponse.json({ error: "Volunteer not found" }, { status: 404 });
      }
      if (volResult.rows[0].role !== "volunteer") {
        await client.query("ROLLBACK");
        return NextResponse.json(
          { error: "Only volunteer accounts can be signed up for shifts" },
          { status: 400 }
        );
      }
    }

    // Lock the shift row to prevent concurrent signups from exceeding headcount
    const shiftResult = await client.query(
      `SELECT s.id,
              s.program_id,
              TO_CHAR(s.shift_date, 'YYYY-MM-DD') AS shift_date,
              TO_CHAR(s.start_time, 'HH24:MI') AS start_time,
              s.duration_minutes,
              s.required_headcount,
              s.is_closed,
              p.is_archived
       FROM shifts s
       INNER JOIN programs p ON p.id = s.program_id
       WHERE s.id = $1
       FOR UPDATE OF s`,
      [shiftId]
    );

    const shift = shiftResult.rows[0];
    if (!shift) {
      await client.query("ROLLBACK");
      return NextResponse.json({ error: "Shift not found" }, { status: 404 });
    }
    if (shift.is_archived) {
      await client.query("ROLLBACK");
      return NextResponse.json(
        { error: "Cannot sign up for shifts in an archived program" },
        { status: 400 }
      );
    }
    if (shift.is_closed) {
      await client.query("ROLLBACK");
      return NextResponse.json(
        { error: "This shift is closed and no longer accepts signups" },
        { status: 400 }
      );
    }

    const memberCheck = await client.query(
      `SELECT 1 FROM program_memberships
       WHERE program_id = $1 AND volunteer_id = $2`,
      [shift.program_id, volunteerId]
    );
    if (memberCheck.rowCount === 0) {
      await client.query("ROLLBACK");
      return NextResponse.json(
        { error: "Volunteer must belong to this program before signing up" },
        { status: 403 }
      );
    }

    const duplicateCheck = await client.query(
      `SELECT 1 FROM signups WHERE shift_id = $1 AND volunteer_id = $2`,
      [shiftId, volunteerId]
    );
    if (duplicateCheck.rowCount > 0) {
      await client.query("ROLLBACK");
      return NextResponse.json(
        { error: "Volunteer is already signed up for this shift" },
        { status: 409 }
      );
    }

    const countResult = await client.query(
      `SELECT COUNT(*)::int AS count FROM signups WHERE shift_id = $1`,
      [shiftId]
    );
    const currentCount = countResult.rows[0].count;
    if (currentCount >= shift.required_headcount) {
      await client.query("ROLLBACK");
      return NextResponse.json(
        { error: "This shift is already filled" },
        { status: 400 }
      );
    }

    const existingShiftsResult = await client.query(
      `SELECT s.id,
              TO_CHAR(s.shift_date, 'YYYY-MM-DD') AS shift_date,
              TO_CHAR(s.start_time, 'HH24:MI') AS start_time,
              s.duration_minutes
       FROM signups su
       INNER JOIN shifts s ON s.id = su.shift_id
       WHERE su.volunteer_id = $1 AND s.id <> $2`,
      [volunteerId, shiftId]
    );

    const overlapping = existingShiftsResult.rows.find((other) =>
      shiftsOverlap(shift, other)
    );
    if (overlapping) {
      await client.query("ROLLBACK");
      return NextResponse.json(
        {
          error: `Overlaps with an existing shift on ${overlapping.shift_date} at ${overlapping.start_time}`,
        },
        { status: 409 }
      );
    }

    const insertResult = await client.query(
      `INSERT INTO signups (shift_id, volunteer_id, created_by)
       VALUES ($1, $2, $3)
       RETURNING id, shift_id, volunteer_id, created_by, created_at`,
      [shiftId, volunteerId, user.id]
    );

    const oldState = deriveFillState({
      signupCount: currentCount,
      requiredHeadcount: shift.required_headcount,
      isClosed: false,
    });
    const newCount = currentCount + 1;
    const newState = deriveFillState({
      signupCount: newCount,
      requiredHeadcount: shift.required_headcount,
      isClosed: false,
    });

    await recordHistoryEvent(client, {
      shiftId,
      eventType: "signup",
      actorId: user.id,
      targetUserId: volunteerId,
    });

    if (oldState !== newState) {
      await recordHistoryEvent(client, {
        shiftId,
        eventType: "fill_state_change",
        actorId: user.id,
        oldState,
        newState,
      });
    }

    // If a cancellation drops a Filled shift back to Open/Partially Filled, restore any dismissed alert
    if (
      oldState === "Filled" &&
      (newState === "Open" || newState === "Partially Filled")
    ) {
      await client.query(`DELETE FROM alert_dismissals WHERE shift_id = $1`, [
        shiftId,
      ]);
    }

    await client.query("COMMIT");

    return NextResponse.json(
      {
        signup: insertResult.rows[0],
        signup_count: newCount,
        fill_state: newState,
      },
      { status: 201 }
    );
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Failed to create signup:", error.message);
    return NextResponse.json({ error: "Could not sign up for shift" }, { status: 500 });
  } finally {
    client.release();
  }
}

export async function DELETE(request, { params }) {
  const { user, response } = await requireAuth();
  if (response) return response;

  const { id } = await params;
  const shiftId = Number(id);
  if (!Number.isInteger(shiftId) || shiftId <= 0) {
    return NextResponse.json({ error: "Invalid shift ID" }, { status: 400 });
  }

  const { searchParams } = new URL(request.url);
  const requestedVolunteerId = searchParams.get("volunteerId");

  let volunteerId = user.id;
  if (user.role === "volunteer") {
    if (requestedVolunteerId && Number(requestedVolunteerId) !== user.id) {
      return NextResponse.json(
        { error: "Volunteers cannot cancel another volunteer's signup" },
        { status: 403 }
      );
    }
  } else if (user.role === "coordinator") {
    volunteerId = Number(requestedVolunteerId);
    if (!Number.isInteger(volunteerId) || volunteerId <= 0) {
      return NextResponse.json(
        { error: "Valid volunteerId query parameter is required" },
        { status: 400 }
      );
    }
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const shiftResult = await client.query(
      `SELECT id, required_headcount, is_closed
       FROM shifts
       WHERE id = $1
       FOR UPDATE`,
      [shiftId]
    );

    const shift = shiftResult.rows[0];
    if (!shift) {
      await client.query("ROLLBACK");
      return NextResponse.json({ error: "Shift not found" }, { status: 404 });
    }
    if (shift.is_closed) {
      await client.query("ROLLBACK");
      return NextResponse.json(
        { error: "Closed shifts cannot have their signups cancelled" },
        { status: 400 }
      );
    }

    const deleteResult = await client.query(
      `DELETE FROM signups
       WHERE shift_id = $1 AND volunteer_id = $2`,
      [shiftId, volunteerId]
    );
    if (deleteResult.rowCount === 0) {
      await client.query("ROLLBACK");
      return NextResponse.json({ error: "Signup not found" }, { status: 404 });
    }

    const countResult = await client.query(
      `SELECT COUNT(*)::int AS count FROM signups WHERE shift_id = $1`,
      [shiftId]
    );
    const newCount = countResult.rows[0].count;
    const oldState = deriveFillState({
      signupCount: newCount + 1,
      requiredHeadcount: shift.required_headcount,
      isClosed: false,
    });
    const newState = deriveFillState({
      signupCount: newCount,
      requiredHeadcount: shift.required_headcount,
      isClosed: false,
    });

    await recordHistoryEvent(client, {
      shiftId,
      eventType: "cancellation",
      actorId: user.id,
      targetUserId: volunteerId,
    });

    if (oldState !== newState) {
      await recordHistoryEvent(client, {
        shiftId,
        eventType: "fill_state_change",
        actorId: user.id,
        oldState,
        newState,
      });
    }

    // If a cancellation drops a Filled shift back to Open/Partially Filled, restore any dismissed alert
    if (
      oldState === "Filled" &&
      (newState === "Open" || newState === "Partially Filled")
    ) {
      await client.query(`DELETE FROM alert_dismissals WHERE shift_id = $1`, [
        shiftId,
      ]);
    }

    await client.query("COMMIT");

    return NextResponse.json({
      ok: true,
      signup_count: newCount,
      fill_state: newState,
    });
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Failed to cancel signup:", error.message);
    return NextResponse.json({ error: "Could not cancel signup" }, { status: 500 });
  } finally {
    client.release();
  }
}
