import { NextResponse } from "next/server";
import pool from "@/lib/db";
import { requireCoordinator } from "@/lib/auth";
import { validateShiftInput } from "@/lib/shift-utils";
import { getMatchingDates } from "@/lib/recurring-utils";
import { recordHistoryEvent } from "@/lib/history";

export async function POST(request, { params }) {
  const { user, response } = await requireCoordinator();
  if (response) return response;

  const { id } = await params;
  const programId = Number(id);
  if (!Number.isInteger(programId) || programId <= 0) {
    return NextResponse.json({ error: "Invalid program ID" }, { status: 400 });
  }

  try {
    const body = await request.json();
    const startDate =
      typeof body.startDate === "string" ? body.startDate.trim() : "";
    const endDate = typeof body.endDate === "string" ? body.endDate.trim() : "";
    const dayOfWeek = Number(body.dayOfWeek);

    if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate) || !/^\d{4}-\d{2}-\d{2}$/.test(endDate)) {
      return NextResponse.json(
        { error: "Valid startDate and endDate (YYYY-MM-DD) are required" },
        { status: 400 }
      );
    }
    if (startDate > endDate) {
      return NextResponse.json(
        { error: "startDate must be on or before endDate" },
        { status: 400 }
      );
    }
    if (!Number.isInteger(dayOfWeek) || dayOfWeek < 0 || dayOfWeek > 6) {
      return NextResponse.json(
        { error: "dayOfWeek must be between 0 (Sunday) and 6 (Saturday)" },
        { status: 400 }
      );
    }

    const validation = validateShiftInput({
      shiftDate: startDate,
      startTime: body.startTime,
      durationMinutes: body.durationMinutes,
      location: body.location,
      requiredHeadcount: body.requiredHeadcount,
    });
    if (!validation.ok) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    const holidayList = Array.isArray(body.holidays) ? body.holidays : [];
    const holidaySet = new Set(
      holidayList
        .map((d) => (typeof d === "string" ? d.trim() : ""))
        .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d))
    );

    const { startTime, durationMinutes, location, requiredHeadcount } =
      validation.values;

    const matchingDates = getMatchingDates({ startDate, endDate, dayOfWeek });

    const client = await pool.connect();
    try {
      await client.query("BEGIN");

      const programCheck = await client.query(
        `SELECT id FROM programs WHERE id = $1`,
        [programId]
      );
      if (programCheck.rowCount === 0) {
        await client.query("ROLLBACK");
        return NextResponse.json({ error: "Program not found" }, { status: 404 });
      }

      const existingResult = await client.query(
        `SELECT TO_CHAR(shift_date, 'YYYY-MM-DD') AS shift_date
         FROM shifts
         WHERE program_id = $1
           AND shift_date BETWEEN $2 AND $3
           AND TO_CHAR(start_time, 'HH24:MI') = $4`,
        [programId, startDate, endDate, startTime]
      );
      const existingSet = new Set(existingResult.rows.map((r) => r.shift_date));

      const created = [];
      const skipped = [];

      for (const date of matchingDates) {
        if (holidaySet.has(date)) {
          skipped.push({ date, reason: "Holiday" });
          continue;
        }
        if (existingSet.has(date)) {
          skipped.push({
            date,
            reason: "Shift already exists at this date and time",
          });
          continue;
        }

        const insertResult = await client.query(
          `INSERT INTO shifts (
             program_id, shift_date, start_time, duration_minutes, location, required_headcount, created_by
           )
           VALUES ($1, $2, $3, $4, $5, $6, $7)
           RETURNING id,
                     TO_CHAR(shift_date, 'YYYY-MM-DD') AS shift_date,
                     TO_CHAR(start_time, 'HH24:MI') AS start_time,
                     location`,
          [
            programId,
            date,
            startTime,
            durationMinutes,
            location,
            requiredHeadcount,
            user.id,
          ]
        );
        const createdShift = insertResult.rows[0];
        await recordHistoryEvent(client, {
          shiftId: createdShift.id,
          eventType: "created",
          actorId: user.id,
        });
        created.push(createdShift);
      }

      await client.query("COMMIT");

      return NextResponse.json({ created, skipped }, { status: 201 });
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  } catch (error) {
    console.error("Failed to generate recurring shifts:", error.message);
    return NextResponse.json(
      { error: "Could not generate recurring shifts" },
      { status: 500 }
    );
  }
}
