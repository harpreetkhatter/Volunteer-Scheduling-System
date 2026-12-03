import pool from "@/lib/db";

export async function getDashboardData(user) {
  const shiftCte = `
    WITH visible_shifts AS (
      SELECT s.id,
             s.program_id,
             p.name AS program_name,
             s.shift_date,
             s.is_closed,
             s.closed_at,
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

  const headlineResult = await pool.query(
    `${shiftCte}
     SELECT
       COUNT(*) FILTER (
         WHERE shift_date >= DATE_TRUNC('week', CURRENT_DATE)::date
           AND shift_date < (DATE_TRUNC('week', CURRENT_DATE) + INTERVAL '7 days')::date
       )::int AS shifts_this_week,
       COUNT(*) FILTER (
         WHERE fill_state = 'Open'
           AND shift_date >= DATE_TRUNC('week', CURRENT_DATE)::date
           AND shift_date < (DATE_TRUNC('week', CURRENT_DATE) + INTERVAL '7 days')::date
       )::int AS open_shifts_this_week,
       COUNT(*) FILTER (
         WHERE is_closed = TRUE
           AND closed_at >= DATE_TRUNC('week', NOW())
           AND closed_at < DATE_TRUNC('week', NOW()) + INTERVAL '7 days'
       )::int AS closed_this_week
     FROM visible_shifts`,
    [user.id, user.role]
  );

  const signupsWeekResult = await pool.query(
    `SELECT COUNT(*)::int AS signups_this_week
     FROM signups su
     INNER JOIN shifts s ON s.id = su.shift_id
     INNER JOIN programs p ON p.id = s.program_id
     WHERE p.is_archived = FALSE
       AND su.created_at >= DATE_TRUNC('week', NOW())
       AND su.created_at < DATE_TRUNC('week', NOW()) + INTERVAL '7 days'
       AND ($2::text = 'coordinator' OR EXISTS (
         SELECT 1 FROM program_memberships pm
         WHERE pm.program_id = p.id AND pm.volunteer_id = $1
       ))`,
    [user.id, user.role]
  );

  const fillStateResult = await pool.query(
    `${shiftCte}
     SELECT fill_state, COUNT(*)::int AS count
     FROM visible_shifts
     GROUP BY fill_state`,
    [user.id, user.role]
  );

  const fillCounts = {
    Open: 0,
    "Partially Filled": 0,
    Filled: 0,
    Closed: 0,
  };
  for (const row of fillStateResult.rows) {
    fillCounts[row.fill_state] = row.count;
  }

  const byProgramResult = await pool.query(
    `${shiftCte}
     SELECT p.id AS program_id,
            p.name AS program_name,
            COUNT(vs.id)::int AS total_shifts,
            COUNT(vs.id) FILTER (WHERE vs.fill_state = 'Open')::int AS open_count,
            COUNT(vs.id) FILTER (WHERE vs.fill_state = 'Partially Filled')::int AS partial_count,
            COUNT(vs.id) FILTER (WHERE vs.fill_state = 'Filled')::int AS filled_count,
            COUNT(vs.id) FILTER (WHERE vs.fill_state = 'Closed')::int AS closed_count
     FROM programs p
     LEFT JOIN visible_shifts vs ON vs.program_id = p.id
     WHERE p.is_archived = FALSE
       AND ($2::text = 'coordinator' OR EXISTS (
         SELECT 1 FROM program_memberships pm
         WHERE pm.program_id = p.id AND pm.volunteer_id = $1
       ))
     GROUP BY p.id, p.name
     ORDER BY p.name ASC`,
    [user.id, user.role]
  );

  const weeklyChartResult = await pool.query(
    `WITH weeks AS (
       SELECT generate_series(
         DATE_TRUNC('week', CURRENT_DATE) - INTERVAL '7 weeks',
         DATE_TRUNC('week', CURRENT_DATE),
         INTERVAL '1 week'
       ) AS week_start
     ),
     visible_signups AS (
       SELECT su.created_at
       FROM signups su
       INNER JOIN shifts s ON s.id = su.shift_id
       INNER JOIN programs p ON p.id = s.program_id
       WHERE p.is_archived = FALSE
         AND ($2::text = 'coordinator' OR EXISTS (
           SELECT 1 FROM program_memberships pm
           WHERE pm.program_id = p.id AND pm.volunteer_id = $1
         ))
     )
     SELECT TO_CHAR(w.week_start, 'MM-DD') AS week_label,
            COUNT(vs.created_at)::int AS signup_count
     FROM weeks w
     LEFT JOIN visible_signups vs
       ON DATE_TRUNC('week', vs.created_at) = w.week_start
     GROUP BY w.week_start
     ORDER BY w.week_start ASC`,
    [user.id, user.role]
  );

  return {
    headline: {
      shiftsThisWeek: headlineResult.rows[0].shifts_this_week,
      openShiftsThisWeek: headlineResult.rows[0].open_shifts_this_week,
      signupsThisWeek: signupsWeekResult.rows[0].signups_this_week,
      closedThisWeek: headlineResult.rows[0].closed_this_week,
    },
    byFillState: fillCounts,
    byProgram: byProgramResult.rows,
    weeklySignups: weeklyChartResult.rows,
  };
}
