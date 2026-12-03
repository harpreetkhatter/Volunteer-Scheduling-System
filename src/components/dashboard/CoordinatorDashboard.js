"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  AlertTriangle,
  CalendarCheck,
  CalendarClock,
  CalendarPlus,
  CheckCircle2,
  FolderPlus,
  Users,
} from "lucide-react";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import Modal from "@/components/ui/Modal";
import { useToast } from "@/components/ui/Toast";
import SignupLineChart from "@/components/charts/SignupLineChart";
import ShiftDonutChart from "@/components/charts/ShiftDonutChart";

export default function CoordinatorDashboard({
  user,
  data,
  understaffedShifts = [],
}) {
  const router = useRouter();
  const { showToast } = useToast();

  const [programs, setPrograms] = useState([]);
  const [programModalOpen, setProgramModalOpen] = useState(false);
  const [shiftModalOpen, setShiftModalOpen] = useState(false);

  const [programName, setProgramName] = useState("");
  const [programDescription, setProgramDescription] = useState("");
  const [savingProgram, setSavingProgram] = useState(false);
  const [programError, setProgramError] = useState("");

  const [shiftProgramId, setShiftProgramId] = useState("");
  const [shiftDate, setShiftDate] = useState("");
  const [startTime, setStartTime] = useState("09:00");
  const [durationMinutes, setDurationMinutes] = useState("120");
  const [location, setLocation] = useState("");
  const [requiredHeadcount, setRequiredHeadcount] = useState("3");
  const [savingShift, setSavingShift] = useState(false);
  const [shiftError, setShiftError] = useState("");

  const todayLabel = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });

  useEffect(() => {
    async function loadPrograms() {
      try {
        const res = await fetch("/api/programs");
        if (res.ok) {
          const json = await res.json();
          setPrograms(json.programs || []);
          if (json.programs?.length > 0) {
            setShiftProgramId(String(json.programs[0].id));
          }
        }
      } catch {
        // Program list is optional for initial render
      }
    }
    loadPrograms();
  }, []);

  const memberCountByProgram = {};
  for (const prog of programs) {
    memberCountByProgram[prog.id] = prog.member_count ?? 0;
  }

  async function handleCreateProgram(event) {
    event.preventDefault();
    setProgramError("");

    if (!programName.trim()) {
      setProgramError("Program name is required.");
      return;
    }

    setSavingProgram(true);
    try {
      const res = await fetch("/api/programs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: programName.trim(),
          description: programDescription.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setProgramError(json.error || "Could not create program.");
        return;
      }

      showToast(`Program "${json.program.name}" created.`, "success");
      setProgramName("");
      setProgramDescription("");
      setProgramModalOpen(false);
      setPrograms((prev) => [{ ...json.program, member_count: 0 }, ...prev]);
      router.refresh();
    } catch {
      setProgramError("Network error while creating program.");
    } finally {
      setSavingProgram(false);
    }
  }

  async function handleCreateShift(event) {
    event.preventDefault();
    setShiftError("");

    if (!shiftProgramId) {
      setShiftError("Please select a program.");
      return;
    }

    setSavingShift(true);
    try {
      const res = await fetch(`/api/programs/${shiftProgramId}/shifts`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          shift_date: shiftDate,
          start_time: startTime,
          duration_minutes: Number(durationMinutes),
          location: location.trim(),
          required_headcount: Number(requiredHeadcount),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setShiftError(json.error || "Could not create shift.");
        return;
      }

      showToast("Shift created successfully.", "success");
      setLocation("");
      setShiftModalOpen(false);
      router.refresh();
    } catch {
      setShiftError("Network error while creating shift.");
    } finally {
      setSavingShift(false);
    }
  }

  return (
    <div>
      <div className="dash-header">
        <div>
          <p className="dash-date">{todayLabel}</p>
          <h1 className="dash-greeting">Welcome back, {user.name}</h1>
          <p className="dash-subtitle">
            Here is a live snapshot of this week&apos;s shifts, signups, and staffing needs.
          </p>
        </div>

        <div className="action-row">
          <Button
            variant="secondary"
            onClick={() => {
              setProgramError("");
              setProgramModalOpen(true);
            }}
          >
            <FolderPlus size={16} />
            Create Program
          </Button>
          <Button
            variant="primary"
            onClick={() => {
              setShiftError("");
              setShiftModalOpen(true);
            }}
          >
            <CalendarPlus size={16} />
            Create Shift
          </Button>
        </div>
      </div>

      <section className="dash-stats-grid">
        <div className="vh-card vh-stat-card">
          <div>
            <div className="vh-stat-label">Shifts This Week</div>
            <div className="vh-stat-value">{data.headline.shiftsThisWeek}</div>
          </div>
          <span className="vh-stat-icon">
            <CalendarClock size={20} />
          </span>
        </div>

        <div className="vh-card vh-stat-card">
          <div>
            <div className="vh-stat-label">Open Shifts This Week</div>
            <div className="vh-stat-value">{data.headline.openShiftsThisWeek}</div>
          </div>
          <span className="vh-stat-icon vh-stat-icon-peach">
            <AlertTriangle size={20} />
          </span>
        </div>

        <div className="vh-card vh-stat-card">
          <div>
            <div className="vh-stat-label">Signups This Week</div>
            <div className="vh-stat-value">{data.headline.signupsThisWeek}</div>
          </div>
          <span className="vh-stat-icon">
            <Users size={20} />
          </span>
        </div>

        <div className="vh-card vh-stat-card">
          <div>
            <div className="vh-stat-label">Shifts Closed This Week</div>
            <div className="vh-stat-value">{data.headline.closedThisWeek}</div>
          </div>
          <span className="vh-stat-icon">
            <CheckCircle2 size={20} />
          </span>
        </div>
      </section>

      <div className="dash-grid-2">
        <Card
          title="Signup Activity"
          subtitle="Volunteer signups per week over the last 8 weeks"
        >
          <SignupLineChart data={data.weeklySignups} />
        </Card>

        <Card
          title="Shift Status Breakdown"
          subtitle="Active shifts across all non-archived programs"
        >
          <ShiftDonutChart byFillState={data.byFillState} />
        </Card>
      </div>

      <div className="dash-grid-equal">
        <Card
          title="Program Overview"
          subtitle="Shifts and volunteer coverage by program"
          action={
            <Button variant="secondary" size="sm" href="/programs">
              All Programs
            </Button>
          }
        >
          {data.byProgram.length === 0 ? (
            <div className="empty-state-box">
              No active programs yet. Create one to start scheduling shifts.
            </div>
          ) : (
            <div className="program-overview-list">
              {data.byProgram.map((row) => {
                const coveredCount = row.filled_count + row.closed_count;
                const progressPct =
                  row.total_shifts > 0
                    ? Math.round((coveredCount / row.total_shifts) * 100)
                    : 0;
                const volunteerCount = memberCountByProgram[row.program_id];

                return (
                  <div key={row.program_id} className="program-overview-item">
                    <div className="program-overview-top">
                      <Link
                        href={`/programs/${row.program_id}`}
                        className="program-overview-name"
                      >
                        {row.program_name}
                      </Link>
                      <span className="meta-text">{progressPct}% covered</span>
                    </div>
                    <div className="program-overview-meta">
                      {row.total_shifts} {row.total_shifts === 1 ? "shift" : "shifts"}
                      {volunteerCount !== undefined && (
                        <> &middot; {volunteerCount} {volunteerCount === 1 ? "volunteer" : "volunteers"}</>
                      )}
                    </div>
                    <div className="vh-progress-track">
                      <div
                        className="vh-progress-fill"
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        <Card
          title="Understaffed Shifts"
          subtitle="Shifts in the next 3 days still needing volunteers"
          action={
            <Button variant="secondary" size="sm" href="/alerts">
              View Alerts
            </Button>
          }
        >
          {understaffedShifts.length === 0 ? (
            <div className="empty-state-box">
              <CalendarCheck
                size={24}
                color="#526d82"
                style={{ marginBottom: 8 }}
              />
              <div>All upcoming shifts in the next 3 days are staffed.</div>
            </div>
          ) : (
            <div className="understaffed-list">
              {understaffedShifts.slice(0, 5).map((shift) => {
                const remaining = Math.max(
                  0,
                  shift.required_headcount - shift.signup_count
                );

                return (
                  <div key={shift.id} className="understaffed-item">
                    <div>
                      <div className="understaffed-title">
                        {shift.program_name}
                      </div>
                      <div className="understaffed-meta">
                        {shift.shift_date} at {shift.start_time} &middot;{" "}
                        {shift.location}
                      </div>
                      <div className="understaffed-meta" style={{ marginTop: 4 }}>
                        <Badge status={shift.fill_state} />{" "}
                        <span style={{ marginLeft: 6 }}>
                          {shift.signup_count}/{shift.required_headcount} filled (
                          {remaining} {remaining === 1 ? "spot" : "spots"} left)
                        </span>
                      </div>
                    </div>
                    <Button
                      variant="secondary"
                      size="sm"
                      href={`/programs/${shift.program_id}`}
                    >
                      View details
                    </Button>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>

      <Modal
        isOpen={programModalOpen}
        onClose={() => setProgramModalOpen(false)}
        title="Create Program"
      >
        {programError && <div className="error-banner">{programError}</div>}
        <form onSubmit={handleCreateProgram} className="form-stack">
          <label className="field">
            <span>Program Name</span>
            <input
              type="text"
              value={programName}
              onChange={(e) => setProgramName(e.target.value)}
              placeholder="e.g. Weekend Food Pantry"
              required
            />
          </label>
          <label className="field">
            <span>Description</span>
            <textarea
              rows={3}
              value={programDescription}
              onChange={(e) => setProgramDescription(e.target.value)}
              placeholder="What do volunteers do in this program?"
            />
          </label>
          <div className="action-row" style={{ justifyContent: "flex-end" }}>
            <Button
              variant="secondary"
              onClick={() => setProgramModalOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={savingProgram}>
              Create Program
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={shiftModalOpen}
        onClose={() => setShiftModalOpen(false)}
        title="Create Shift"
      >
        {shiftError && <div className="error-banner">{shiftError}</div>}
        {programs.length === 0 ? (
          <p className="subtitle">
            Create an active program first before adding a shift.
          </p>
        ) : (
          <form onSubmit={handleCreateShift} className="form-stack">
            <label className="field">
              <span>Program</span>
              <select
                value={shiftProgramId}
                onChange={(e) => setShiftProgramId(e.target.value)}
                required
              >
                {programs.map((prog) => (
                  <option key={prog.id} value={prog.id}>
                    {prog.name}
                  </option>
                ))}
              </select>
            </label>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: 12,
              }}
            >
              <label className="field">
                <span>Date</span>
                <input
                  type="date"
                  value={shiftDate}
                  onChange={(e) => setShiftDate(e.target.value)}
                  required
                />
              </label>
              <label className="field">
                <span>Start Time</span>
                <input
                  type="time"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  required
                />
              </label>
            </div>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: 12,
              }}
            >
              <label className="field">
                <span>Duration (minutes)</span>
                <input
                  type="number"
                  min={15}
                  step={15}
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(e.target.value)}
                  required
                />
              </label>
              <label className="field">
                <span>Required Volunteers</span>
                <input
                  type="number"
                  min={1}
                  value={requiredHeadcount}
                  onChange={(e) => setRequiredHeadcount(e.target.value)}
                  required
                />
              </label>
            </div>
            <label className="field">
              <span>Location</span>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. Community Center Hall B"
                required
              />
            </label>
            <div className="action-row" style={{ justifyContent: "flex-end" }}>
              <Button
                variant="secondary"
                onClick={() => setShiftModalOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" variant="primary" loading={savingShift}>
                Create Shift
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
