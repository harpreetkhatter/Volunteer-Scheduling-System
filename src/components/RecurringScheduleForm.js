"use client";

import { useState } from "react";

const DAYS_OF_WEEK = [
  { value: 0, label: "Sunday" },
  { value: 1, label: "Monday" },
  { value: 2, label: "Tuesday" },
  { value: 3, label: "Wednesday" },
  { value: 4, label: "Thursday" },
  { value: 5, label: "Friday" },
  { value: 6, label: "Saturday" },
];

export default function RecurringScheduleForm({ programId, onGenerated }) {
  const [open, setOpen] = useState(false);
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

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setResult(null);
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
          location,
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
      if (onGenerated) {
        await onGenerated();
      }
    } catch {
      setError("Network error while generating shifts");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="recurring-wrapper">
      <button
        type="button"
        className="btn-secondary"
        onClick={() => setOpen(!open)}
      >
        {open ? "Hide Recurring Generator" : "Generate Recurring Schedule"}
      </button>

      {open && (
        <div className="edit-box">
          {error && <div className="error-banner">{error}</div>}

          <form onSubmit={handleSubmit} className="shift-form">
            <label className="field">
              <span>Start date</span>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                required
              />
            </label>

            <label className="field">
              <span>End date</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                required
              />
            </label>

            <label className="field">
              <span>Day of week</span>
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
              <span>Start time</span>
              <input
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                required
              />
            </label>

            <label className="field">
              <span>Duration (min)</span>
              <input
                type="number"
                min={1}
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
              <span>Volunteers needed</span>
              <input
                type="number"
                min={1}
                value={requiredHeadcount}
                onChange={(e) => setRequiredHeadcount(e.target.value)}
                required
              />
            </label>

            <label className="field">
              <span>Exclude holidays (YYYY-MM-DD, comma-separated)</span>
              <input
                type="text"
                value={holidaysText}
                onChange={(e) => setHolidaysText(e.target.value)}
                placeholder="2026-12-25, 2027-01-01"
              />
            </label>

            <div className="shift-form-submit">
              <button
                type="submit"
                className="btn-primary"
                disabled={submitting}
              >
                {submitting ? "Generating..." : "Generate Shifts"}
              </button>
            </div>
          </form>

          {result && (
            <div className="result-box">
              <p>
                <strong>Created ({result.created.length}):</strong>{" "}
                {result.created.length > 0
                  ? result.created.map((s) => s.shift_date).join(", ")
                  : "None"}
              </p>
              <p>
                <strong>Skipped ({result.skipped.length}):</strong>{" "}
                {result.skipped.length > 0
                  ? result.skipped
                      .map((s) => `${s.date} (${s.reason})`)
                      .join(", ")
                  : "None"}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
