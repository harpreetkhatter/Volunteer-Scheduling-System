import Link from "next/link";
import CoordinatorDashboard from "@/components/dashboard/CoordinatorDashboard";
import VolunteerDashboard from "@/components/dashboard/VolunteerDashboard";
import { getUnderstaffedAlerts } from "@/lib/alerts";
import { getCurrentUser } from "@/lib/auth";
import { getDashboardData } from "@/lib/dashboard";
import pool from "@/lib/db";

export default async function HomePage() {
  const user = await getCurrentUser();

  if (!user) {
    return (
      <main className="container">
        <div className="card auth-card" style={{ maxWidth: 520, textAlign: "center" }}>
          <h1>VolunteerHub</h1>
          <p className="subtitle">
            Coordinate programs, publish shifts, and keep every community event staffed without spreadsheets.
          </p>
          <div className="action-row" style={{ justifyContent: "center" }}>
            <Link href="/login" className="btn-primary">
              Sign in
            </Link>
            <Link href="/signup" className="btn-secondary">
              Create account
            </Link>
          </div>
        </div>
      </main>
    );
  }

  if (user.role === "coordinator") {
    const [data, understaffedShifts] = await Promise.all([
      getDashboardData(user),
      getUnderstaffedAlerts(user),
    ]);

    return (
      <CoordinatorDashboard
        user={user}
        data={data}
        understaffedShifts={understaffedShifts}
      />
    );
  }

  const [programsRes, upcomingRes, availableRes, totalSignupsRes] =
    await Promise.all([
      pool.query(
        `SELECT p.id, p.name, p.description, COUNT(s.id)::int AS shift_count
         FROM programs p
         INNER JOIN program_memberships pm
           ON pm.program_id = p.id AND pm.volunteer_id = $1
         LEFT JOIN shifts s ON s.program_id = p.id
         WHERE p.is_archived = FALSE
         GROUP BY p.id
         ORDER BY p.name ASC`,
        [user.id]
      ),
      pool.query(
        `SELECT s.id, s.program_id, p.name AS program_name,
                TO_CHAR(s.shift_date, 'YYYY-MM-DD') AS shift_date,
                TO_CHAR(s.start_time, 'HH24:MI') AS start_time,
                s.duration_minutes, s.location, s.required_headcount,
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
           AND s.is_closed = FALSE
           AND s.shift_date >= CURRENT_DATE
         GROUP BY s.id, p.name
         ORDER BY s.shift_date ASC, s.start_time ASC`,
        [user.id]
      ),
      pool.query(
        `SELECT s.id
         FROM shifts s
         INNER JOIN programs p ON p.id = s.program_id
         INNER JOIN program_memberships pm
           ON pm.program_id = p.id AND pm.volunteer_id = $1
         LEFT JOIN signups su ON su.shift_id = s.id
         WHERE p.is_archived = FALSE
           AND s.is_closed = FALSE
           AND s.shift_date >= CURRENT_DATE
           AND NOT EXISTS (
             SELECT 1 FROM signups su2
             WHERE su2.shift_id = s.id AND su2.volunteer_id = $1
           )
         GROUP BY s.id
         HAVING COUNT(su.id) < s.required_headcount`,
        [user.id]
      ),
      pool.query(
        `SELECT COUNT(*)::int AS total_signups
         FROM signups
         WHERE volunteer_id = $1`,
        [user.id]
      ),
    ]);

  return (
    <VolunteerDashboard
      user={user}
      programs={programsRes.rows}
      upcomingShifts={upcomingRes.rows}
      availableShifts={availableRes.rows}
      totalSignups={totalSignupsRes.rows[0]?.total_signups ?? 0}
    />
  );
}
