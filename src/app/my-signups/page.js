import { redirect } from "next/navigation";
import MySignupsClient from "@/components/MySignupsClient";
import { getCurrentUser } from "@/lib/auth";
import pool from "@/lib/db";

export default async function MySignupsPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const result = await pool.query(
    `SELECT s.id,
            s.program_id,
            p.name AS program_name,
            TO_CHAR(s.shift_date, 'YYYY-MM-DD') AS shift_date,
            TO_CHAR(s.start_time, 'HH24:MI') AS start_time,
            s.duration_minutes,
            s.location,
            s.required_headcount,
            s.is_closed,
            COUNT(su_all.id)::int AS signup_count,
            CASE
              WHEN s.is_closed THEN 'Closed'
              WHEN COUNT(su_all.id) = 0 THEN 'Open'
              WHEN COUNT(su_all.id) < s.required_headcount THEN 'Partially Filled'
              ELSE 'Filled'
            END AS fill_state
     FROM signups su_self
     INNER JOIN shifts s ON s.id = su_self.shift_id
     INNER JOIN programs p ON p.id = s.program_id
     LEFT JOIN signups su_all ON su_all.shift_id = s.id
     WHERE su_self.volunteer_id = $1
       AND p.is_archived = FALSE
     GROUP BY s.id, p.name
     ORDER BY s.shift_date DESC, s.start_time DESC`,
    [user.id]
  );

  return <MySignupsClient initialSignups={result.rows} />;
}
