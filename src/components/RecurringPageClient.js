"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { CalendarRange } from "lucide-react";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import { useToast } from "@/components/ui/Toast";

const DAYS_OF_WEEK = [
  { value: 0, label: "Sunday" },
  { value: 1, label: "Monday" },
  { value: 2, label: "Tuesday" },
  { value: 3, label: "Wednesday" },
  { value: 4, label: "Thursday" },
  { value: 5, label: "Friday" },
  { value: 6, label: "Saturday" },
];

export default function RecurringPageClient({ programs = [] }) {
  const router = useRouter();
  const { showToast } = useToast();

  const [programId, setProgramId] = useState(
    programs[0]?.id ? String(programs[0].id) : ""
  );
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [dayOfWeek, setDayOfWeek] = useState(6);
  const [startTime, setStartTime] = useState("09:00");
  const [durationMinutes, setDurationMinutes] = useState(120);
  const [location, setLocation] = useState("");
  const [requiredHeadcount, setRequiredHeadcount] = useState(3);
  const [holidaysText, setHolidaysText] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setResult(null);

    if (!programId) {
      setError("Please select a program.");
      return;
    }

    setSubmitting(true);
    const holidays = holidaysText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    try {
      const res = await fetch(`/api/programs/${programId}/recurring-shifts`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          startDate,
          endDate,
          dayOfWeek: Number(dayOfWeek),
          startTime,
          durationMinutes: Number(durationMinutes),
          location: location.trim(),
          requiredHeadcount: Number(requiredHeadcount),
          holidays,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not generate recurring shifts");
        return;
      }

      setResult(data);
      showToast(
        `Generated ${data.created.length} shifts (${data.skipped.length} skipped).`,
        "success"
      );
      router.refresh();
    } catch {
      setError("Network error while generating recurring shifts");
    } finally {
      setSubmitting(false);
    }
  }

  const skippedHolidays =
    result?.skipped?.filter((s) => s.reason.toLowerCase().includes("holiday")) || [];
  const skippedExisting =
    result?.skipped?.filter((s) => !s.reason.toLowerCase().includes("holiday")) || [];

  return (
    <div>
      <div className="dash-header">
        <div>
          <h1 className="dash-greeting">Recurring Schedule</h1>
          <p className="dash-subtitle">
            Generate weekly shifts across a date range with optional holiday exclusions.
          </p>
        </div>
      </div>

      <Card
        title="Schedule Generator"
        subtitle="Select a program and weekly pattern"
      >
        {programs.length === 0 ? (
          <div className="empty-state-box">
            Create an active program first before generating a recurring schedule.
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="form-stack">
            {error && <div className="error-banner">{error}</div>}

            <div className="filter-bar">
              <label className="field">
                <span>Program</span>
                <select
                  value={programId}
                  onChange={(e) => setProgramId(e.target.value)}
                  required
                >
                  {programs.map((prog) => (
                    <option key={prog.id} value={prog.id}>
                      {prog.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="field">
                <span>Start Date</span>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  required
                />
              </label>

              <label className="field">
                <span>End Date</span>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  required
                />
              </label>

              <label className="field">
                <span>Day of Week</span>
                <select
                  value={dayOfWeek}
                  onChange={(e) => setDayOfWeek(e.target.value)}
                >
                  {DAYS_OF_WEEK.map((d) => (
                    <option key={d.value} value={d.value}>
                      {d.label}
                    </option>
                  ))}
                </select>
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
                <span>Location</span>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="e.g. Community Center"
                  required
                />
              </label>

              <label className="field">
                <span>Required Headcount</span>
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
              <span>Holiday Exclusion Dates (YYYY-MM-DD, comma-separated)</span>
              <input
                type="text"
                value={holidaysText}
                onChange={(e) => setHolidaysText(e.target.value)}
                placeholder="2026-12-25, 2027-01-01"
              />
            </label>

            <div className="action-row">
              <Button type="submit" variant="primary" loading={submitting}>
                <CalendarRange size={16} />
                Generate Schedule
              </Button>
            </div>
          </form>
        )}
      </Card>

      {result && (
        <div className="section-gap" style={{ marginTop: 20 }}>
          <Card
            title="Generation Results"
            action={
              <Button
                variant="secondary"
                size="sm"
                href={`/programs/${programId}`}
              >
                Open Program
              </Button>
            }
          >
            <div className="result-box">
              <div>
                <Badge variant="Filled">
                  Created Shifts ({result.created.length})
                </Badge>
                <p style={{ marginTop: 6 }}>
                  {result.created.length > 0
                    ? result.created.map((s) => s.shift_date).join(", ")
                    : "None"}
                </p>
              </div>

              <div style={{ marginTop: 8 }}>
                <Badge variant="Peach">
                  Skipped Holidays ({skippedHolidays.length})
                </Badge>
                <p style={{ marginTop: 6 }}>
                  {skippedHolidays.length > 0
                    ? skippedHolidays.map((s) => s.date).join(", ")
                    : "None"}
                </p>
              </div>

              <div style={{ marginTop: 8 }}>
                <Badge variant="Closed">
                  Skipped Existing Shifts ({skippedExisting.length})
                </Badge>
                <p style={{ marginTop: 6 }}>
                  {skippedExisting.length > 0
                    ? skippedExisting.map((s) => `${s.date} (${s.reason})`).join(", ")
                    : "None"}
                </p>
              </div>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
