import pool from "@/lib/db";

export async function getUnderstaffedAlerts(user = null) {
  const isCoordinator = !user || user.role === "coordinator";
  const params = isCoordinator ? [] : [user.id];
  const membershipFilter = isCoordinator
    ? ""
    : `AND EXISTS (
         SELECT 1 FROM program_memberships pm
         WHERE pm.program_id = p.id AND pm.volunteer_id = $1
       )`;

  const result = await pool.query(
    `SELECT s.id,
            s.program_id,
            p.name AS program_name,
            TO_CHAR(s.shift_date, 'YYYY-MM-DD') AS shift_date,
            TO_CHAR(s.start_time, 'HH24:MI') AS start_time,
            s.duration_minutes,
            s.location,
            s.required_headcount,
            COUNT(su.id)::int AS signup_count,
            CASE
              WHEN COUNT(su.id) = 0 THEN 'Open'
              ELSE 'Partially Filled'
            END AS fill_state
     FROM shifts s
     INNER JOIN programs p ON p.id = s.program_id
     LEFT JOIN signups su ON su.shift_id = s.id
     LEFT JOIN alert_dismissals ad ON ad.shift_id = s.id
     WHERE p.is_archived = FALSE
       AND s.is_closed = FALSE
       AND s.shift_date >= CURRENT_DATE
       AND s.shift_date <= (CURRENT_DATE + INTERVAL '3 days')::date
       AND ad.shift_id IS NULL
       ${membershipFilter}
     GROUP BY s.id, p.name
     HAVING COUNT(su.id) < s.required_headcount
     ORDER BY s.shift_date ASC, s.start_time ASC`,
    params
  );

  return result.rows;
}

export async function getUnderstaffedAlertCount(user = null) {
  try {
    const alerts = await getUnderstaffedAlerts(user);
    return alerts.length;
  } catch {
    return 0;
  }
}
