import { NextResponse } from "next/server";
import pool from "@/lib/db";
import { requireAuth } from "@/lib/auth";
import { parseShiftQueryParams } from "@/lib/shift-query";

export async function GET(request) {
  const { user, response } = await requireAuth();
  if (response) return response;

  try {
    const { searchParams } = new URL(request.url);
    const {
      search,
      programId,
      fillState,
      date,
      sortColumn,
      sortOrder,
      page,
      limit,
      offset,
    } = parseShiftQueryParams(searchParams);

    const conditions = [];
    const values = [user.id, user.role];

    if (search) {
      values.push(`%${search}%`);
      conditions.push(
        `(program_name ILIKE $${values.length} OR location ILIKE $${values.length})`
      );
    }
    if (programId) {
      values.push(programId);
      conditions.push(`program_id = $${values.length}`);
    }
    if (fillState) {
      values.push(fillState);
      conditions.push(`fill_state = $${values.length}`);
    }
    if (date) {
      values.push(date);
      conditions.push(`shift_date = $${values.length}`);
    }

    const whereClause =
      conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

    const baseCte = `
      WITH shift_summary AS (
        SELECT s.id,
               s.program_id,
               p.name AS program_name,
               TO_CHAR(s.shift_date, 'YYYY-MM-DD') AS shift_date,
               TO_CHAR(s.start_time, 'HH24:MI') AS start_time,
               s.duration_minutes,
               s.location,
               s.required_headcount,
               s.is_closed,
               COUNT(su.id)::int AS signup_count,
               COALESCE(BOOL_OR(su.volunteer_id = $1), FALSE) AS is_signed_up,
               CASE
                 WHEN s.is_closed THEN 'Closed'
                 WHEN COUNT(su.id) = 0 THEN 'Open'
                 WHEN COUNT(su.id) < s.required_headcount THEN 'Partially Filled'
                 ELSE 'Filled'
               END AS fill_state
        FROM shifts s
        INNER JOIN programs p ON p.id = s.program_id
        LEFT JOIN signups su ON su.shift_id = s.id
        WHERE p.is_archived = FALSE
          AND ($2::text = 'coordinator' OR EXISTS (
            SELECT 1 FROM program_memberships pm
            WHERE pm.program_id = p.id AND pm.volunteer_id = $1
          ))
        GROUP BY s.id, p.name
      )
    `;

    const countResult = await pool.query(
      `${baseCte}
       SELECT COUNT(*)::int AS total_count
       FROM shift_summary
       ${whereClause}`,
      values
    );
    const totalCount = countResult.rows[0].total_count;

    const dataValues = [...values, limit, offset];
    const limitParam = `$${dataValues.length - 1}`;
    const offsetParam = `$${dataValues.length}`;

    // Secondary sort keeps page order deterministic when primary values tie
    const secondaryOrder =
      sortColumn === "shift_date"
        ? "start_time ASC, id ASC"
        : "shift_date ASC, start_time ASC, id ASC";

    const shiftsResult = await pool.query(
      `${baseCte}
       SELECT *
       FROM shift_summary
       ${whereClause}
       ORDER BY ${sortColumn} ${sortOrder}, ${secondaryOrder}
       LIMIT ${limitParam} OFFSET ${offsetParam}`,
      dataValues
    );

    return NextResponse.json({
      shifts: shiftsResult.rows,
      totalCount,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(totalCount / limit)),
    });
  } catch (error) {
    console.error("Failed to search shifts:", error.message);
    return NextResponse.json({ error: "Could not load shifts" }, { status: 500 });
  }
}
