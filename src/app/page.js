import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { getDashboardData } from "@/lib/dashboard";

export default async function HomePage() {
  const user = await getCurrentUser();

  if (!user) {
    return (
      <main className="container">
        <div className="card">
          <h1>Volunteer Scheduling System</h1>
          <p className="subtitle">
            Sign in to view your volunteer programs, sign up for shifts, or manage schedules.
          </p>
          <div className="action-row">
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

  const data = await getDashboardData(user);
  const maxWeekly = Math.max(
    1,
    ...data.weeklySignups.map((w) => w.signup_count)
  );

  return (
    <main className="container">
      <div className="page-header">
        <div>
          <h1>Dashboard</h1>
          <p className="subtitle">
            Welcome back, <strong>{user.name}</strong> ({user.role}).
          </p>
        </div>
        <div className="action-row">
          <Link href="/programs" className="btn-secondary">
            Programs
          </Link>
          <Link href="/shifts" className="btn-primary">
            Find Shifts
          </Link>
        </div>
      </div>

      <section className="stats-grid section-gap">
        <div className="card stat-card">
          <span className="meta-text">Shifts this week</span>
          <strong className="stat-value">{data.headline.shiftsThisWeek}</strong>
        </div>
        <div className="card stat-card">
          <span className="meta-text">Open shifts this week</span>
          <strong className="stat-value">
            {data.headline.openShiftsThisWeek}
          </strong>
        </div>
        <div className="card stat-card">
          <span className="meta-text">Signups this week</span>
          <strong className="stat-value">
            {data.headline.signupsThisWeek}
          </strong>
        </div>
        <div className="card stat-card">
          <span className="meta-text">Closed this week</span>
          <strong className="stat-value">{data.headline.closedThisWeek}</strong>
        </div>
      </section>

      <div className="dashboard-two-col section-gap">
        <section className="card">
          <h2>Shifts by Fill State</h2>
          <div className="breakdown-list">
            {Object.entries(data.byFillState).map(([state, count]) => (
              <div key={state} className="breakdown-row">
                <span>{state}</span>
                <strong>{count}</strong>
              </div>
            ))}
          </div>
        </section>

        <section className="card">
          <h2>Signups (Last 8 Weeks)</h2>
          <div className="bar-chart">
            {data.weeklySignups.map((week) => {
              const heightPct = Math.round((week.signup_count / maxWeekly) * 100);
              return (
                <div key={week.week_label} className="bar-col">
                  <span className="bar-count">{week.signup_count}</span>
                  <div className="bar-track">
                    <div
                      className="bar-fill"
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                  <span className="bar-label">{week.week_label}</span>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      <section className="card">
        <h2>Shifts by Program</h2>
        {data.byProgram.length === 0 ? (
          <p className="subtitle">No active programs to display.</p>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Program</th>
                  <th>Total</th>
                  <th>Open</th>
                  <th>Partially Filled</th>
                  <th>Filled</th>
                  <th>Closed</th>
                </tr>
              </thead>
              <tbody>
                {data.byProgram.map((row) => (
                  <tr key={row.program_id}>
                    <td>
                      <Link href={`/programs/${row.program_id}`}>
                        {row.program_name}
                      </Link>
                    </td>
                    <td>{row.total_shifts}</td>
                    <td>{row.open_count}</td>
                    <td>{row.partial_count}</td>
                    <td>{row.filled_count}</td>
                    <td>{row.closed_count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
