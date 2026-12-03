"use client";

import Link from "next/link";
import {
  BellRing,
  CalendarCheck,
  CalendarDays,
  FolderKanban,
  Search,
} from "lucide-react";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";

export default function VolunteerDashboard({
  user,
  programs = [],
  upcomingShifts = [],
  availableShifts = [],
  totalSignups = 0,
}) {
  const todayLabel = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });

  const todayIso = new Date().toISOString().slice(0, 10);
  const threeDaysLaterIso = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);

  const reminders = upcomingShifts.filter(
    (s) => s.shift_date >= todayIso && s.shift_date <= threeDaysLaterIso
  );

  return (
    <div>
      <div className="dash-header">
        <div>
          <p className="dash-date">{todayLabel}</p>
          <h1 className="dash-greeting">Welcome back, {user.name}</h1>
          <p className="dash-subtitle">
            View your upcoming shifts, enrolled programs, and open volunteer opportunities.
          </p>
        </div>

        <div className="action-row">
          <Button variant="secondary" href="/my-signups">
            My Signups
          </Button>
          <Button variant="primary" href="/shifts">
            <Search size={16} />
            Browse Shifts
          </Button>
        </div>
      </div>

      <section className="dash-stats-grid">
        <div className="vh-card vh-stat-card">
          <div>
            <div className="vh-stat-label">My Programs</div>
            <div className="vh-stat-value">{programs.length}</div>
          </div>
          <span className="vh-stat-icon">
            <FolderKanban size={20} />
          </span>
        </div>

        <div className="vh-card vh-stat-card">
          <div>
            <div className="vh-stat-label">Upcoming Shifts</div>
            <div className="vh-stat-value">{upcomingShifts.length}</div>
          </div>
          <span className="vh-stat-icon vh-stat-icon-peach">
            <CalendarCheck size={20} />
          </span>
        </div>

        <div className="vh-card vh-stat-card">
          <div>
            <div className="vh-stat-label">My Total Signups</div>
            <div className="vh-stat-value">{totalSignups}</div>
          </div>
          <span className="vh-stat-icon">
            <CalendarDays size={20} />
          </span>
        </div>

        <div className="vh-card vh-stat-card">
          <div>
            <div className="vh-stat-label">Available Shifts</div>
            <div className="vh-stat-value">{availableShifts.length}</div>
          </div>
          <span className="vh-stat-icon">
            <Search size={20} />
          </span>
        </div>
      </section>

      {reminders.length > 0 && (
        <div className="section-gap">
          <Card
            title="Upcoming Reminders"
            subtitle="Your signed-up shifts happening within the next 3 days"
          >
            <div className="understaffed-list">
              {reminders.map((shift) => (
                <div key={shift.id} className="understaffed-item">
                  <div>
                    <div className="title-row">
                      <BellRing size={16} color="#526d82" />
                      <strong>{shift.program_name}</strong>
                      <Badge variant="Peach">Upcoming Soon</Badge>
                    </div>
                    <p className="understaffed-meta" style={{ marginTop: 4 }}>
                      {shift.shift_date} at {shift.start_time} &middot;{" "}
                      {shift.duration_minutes} min &middot; {shift.location}
                    </p>
                  </div>
                  <Button variant="secondary" size="sm" href="/my-signups">
                    Manage
                  </Button>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      <div className="dash-grid-equal">
        <Card
          title="My Upcoming Shifts"
          subtitle="Shifts you are currently registered for"
          action={
            <Button variant="secondary" size="sm" href="/my-signups">
              View All
            </Button>
          }
        >
          {upcomingShifts.length === 0 ? (
            <div className="empty-state-box">
              <div>You have no upcoming shifts yet.</div>
              <div style={{ marginTop: 10 }}>
                <Button variant="primary" size="sm" href="/shifts">
                  Browse Shifts
                </Button>
              </div>
            </div>
          ) : (
            <div className="program-overview-list">
              {upcomingShifts.slice(0, 5).map((shift) => (
                <div key={shift.id} className="program-overview-item">
                  <div className="program-overview-top">
                    <Link
                      href={`/programs/${shift.program_id}`}
                      className="program-overview-name"
                    >
                      {shift.program_name}
                    </Link>
                    <Badge status={shift.fill_state} />
                  </div>
                  <div className="program-overview-meta" style={{ marginBottom: 0 }}>
                    {shift.shift_date} at {shift.start_time} &middot; {shift.location}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card
          title="My Programs"
          subtitle="Programs you are a member of"
          action={
            <Button variant="secondary" size="sm" href="/programs">
              All Programs
            </Button>
          }
        >
          {programs.length === 0 ? (
            <div className="empty-state-box">
              You have not been added to any programs yet. Contact your coordinator.
            </div>
          ) : (
            <div className="program-overview-list">
              {programs.map((prog) => (
                <div key={prog.id} className="program-overview-item">
                  <div className="program-overview-top">
                    <Link
                      href={`/programs/${prog.id}`}
                      className="program-overview-name"
                    >
                      {prog.name}
                    </Link>
                    <span className="meta-text">
                      {prog.shift_count ?? 0} shifts
                    </span>
                  </div>
                  {prog.description && (
                    <div className="program-overview-meta" style={{ marginBottom: 0 }}>
                      {prog.description}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
