"use client";

import { useEffect, useState } from "react";
import { useToast } from "@/components/ui/Toast";
import { hasShiftEnded } from "@/lib/shift-utils";
import RecurringScheduleForm from "./RecurringScheduleForm";
import ShiftTimeline from "./ShiftTimeline";

function getBadgeClass(fillState) {
  if (fillState === "Open") return "badge badge-open";
  if (fillState === "Partially Filled") return "badge badge-partial";
  if (fillState === "Filled") return "badge badge-filled";
  return "badge badge-closed";
}

export default function ProgramShifts({ programId, currentUser, members = [] }) {
  const isCoordinator = currentUser.role === "coordinator";
  const { showToast } = useToast();
  const [shifts, setShifts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [shiftDate, setShiftDate] = useState("");
  const [startTime, setStartTime] = useState("09:00");
  const [durationMinutes, setDurationMinutes] = useState(120);
  const [location, setLocation] = useState("");
  const [requiredHeadcount, setRequiredHeadcount] = useState(3);
  const [creating, setCreating] = useState(false);

  const [editingShiftId, setEditingShiftId] = useState(null);
  const [editForm, setEditForm] = useState({
    shiftDate: "",
    startTime: "",
    durationMinutes: 60,
    location: "",
    requiredHeadcount: 1,
  });

  const [selectedVolunteerByShift, setSelectedVolunteerByShift] = useState({});
  const [openTimelineShiftId, setOpenTimelineShiftId] = useState(null);

  async function loadShifts() {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/programs/${programId}/shifts`);
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not load shifts");
        return;
      }
      setShifts(data.shifts);
    } catch {
      setError("Network error while loading shifts");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadShifts();
  }, [programId]);

  async function handleCreateShift(e) {
    e.preventDefault();
    setError("");
    setCreating(true);
    try {
      const res = await fetch(`/api/programs/${programId}/shifts`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          shiftDate,
          startTime,
          durationMinutes: Number(durationMinutes),
          location,
          requiredHeadcount: Number(requiredHeadcount),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not create shift");
        return;
      }
      setShiftDate("");
      setLocation("");
      await loadShifts();
    } catch {
      setError("Network error while creating shift");
    } finally {
      setCreating(false);
    }
  }

  function startEdit(shift) {
    setEditingShiftId(shift.id);
    setEditForm({
      shiftDate: shift.shift_date,
      startTime: shift.start_time,
      durationMinutes: shift.duration_minutes,
      location: shift.location,
      requiredHeadcount: shift.required_headcount,
    });
  }

  async function handleSaveEdit(e) {
    e.preventDefault();
    setError("");
    try {
      const res = await fetch(`/api/shifts/${editingShiftId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          shiftDate: editForm.shiftDate,
          startTime: editForm.startTime,
          durationMinutes: Number(editForm.durationMinutes),
          location: editForm.location,
          requiredHeadcount: Number(editForm.requiredHeadcount),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not update shift");
        return;
      }
      setEditingShiftId(null);
      await loadShifts();
    } catch {
      setError("Network error while updating shift");
    }
  }

  async function handleDeleteShift(shiftId) {
    setError("");
    try {
      const res = await fetch(`/api/shifts/${shiftId}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) {
        const msg = data.error || "Could not delete shift";
        setError(msg);
        showToast(msg, "error");
        return;
      }
      showToast("Shift deleted.", "success");
      await loadShifts();
    } catch {
      const msg = "Network error while deleting shift";
      setError(msg);
      showToast(msg, "error");
    }
  }

  async function handleCloseShift(shiftId) {
    setError("");
    try {
      const res = await fetch(`/api/shifts/${shiftId}/close`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        const msg = data.error || "Could not close shift";
        setError(msg);
        showToast(msg, "error");
        return;
      }
      showToast("Shift closed.", "success");
      await loadShifts();
    } catch {
      const msg = "Network error while closing shift";
      setError(msg);
      showToast(msg, "error");
    }
  }

  async function handleSignup(shiftId, volunteerId) {
    setError("");
    try {
      const body = volunteerId ? { volunteerId: Number(volunteerId) } : {};
      const res = await fetch(`/api/shifts/${shiftId}/signups`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not sign up for shift");
        return;
      }
      setSelectedVolunteerByShift((prev) => ({ ...prev, [shiftId]: "" }));
      await loadShifts();
    } catch {
      setError("Network error while signing up");
    }
  }

  async function handleCancelSignup(shiftId, volunteerId) {
    setError("");
    try {
      const query = volunteerId ? `?volunteerId=${volunteerId}` : "";
      const res = await fetch(`/api/shifts/${shiftId}/signups${query}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not cancel signup");
        return;
      }
      await loadShifts();
    } catch {
      setError("Network error while cancelling signup");
    }
  }

  return (
    <section className="card">
      <div className="page-header">
        <h2>Shifts ({shifts.length})</h2>
        {isCoordinator && (
          <RecurringScheduleForm programId={programId} onGenerated={loadShifts} />
        )}
      </div>

      {error && <div className="error-banner">{error}</div>}

      {isCoordinator && (
        <form onSubmit={handleCreateShift} className="shift-form">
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

          <div className="shift-form-submit">
            <button type="submit" className="btn-primary" disabled={creating}>
              {creating ? "Adding..." : "Add Shift"}
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <p className="subtitle">Loading shifts...</p>
      ) : shifts.length === 0 ? (
        <p className="subtitle">No shifts scheduled for this program yet.</p>
      ) : (
        <div className="shift-list">
          {shifts.map((shift) => {
            const signups = shift.signups || [];
            const signedUpIds = new Set(signups.map((s) => s.volunteer_id));
            const isSelfSignedUp = signedUpIds.has(currentUser.id);
            const availableMembers = members.filter((m) => !signedUpIds.has(m.id));
            const selectedVol = selectedVolunteerByShift[shift.id] || "";

            return (
              <div key={shift.id} className="shift-row">
                {editingShiftId === shift.id ? (
                  <form onSubmit={handleSaveEdit} className="shift-form">
                    <label className="field">
                      <span>Date</span>
                      <input
                        type="date"
                        value={editForm.shiftDate}
                        onChange={(e) =>
                          setEditForm({ ...editForm, shiftDate: e.target.value })
                        }
                        required
                      />
                    </label>

                    <label className="field">
                      <span>Start time</span>
                      <input
                        type="time"
                        value={editForm.startTime}
                        onChange={(e) =>
                          setEditForm({ ...editForm, startTime: e.target.value })
                        }
                        required
                      />
                    </label>

                    <label className="field">
                      <span>Duration (min)</span>
                      <input
                        type="number"
                        min={1}
                        value={editForm.durationMinutes}
                        onChange={(e) =>
                          setEditForm({
                            ...editForm,
                            durationMinutes: e.target.value,
                          })
                        }
                        required
                      />
                    </label>

                    <label className="field">
                      <span>Location</span>
                      <input
                        type="text"
                        value={editForm.location}
                        onChange={(e) =>
                          setEditForm({ ...editForm, location: e.target.value })
                        }
                        required
                      />
                    </label>

                    <label className="field">
                      <span>Volunteers needed</span>
                      <input
                        type="number"
                        min={1}
                        value={editForm.requiredHeadcount}
                        onChange={(e) =>
                          setEditForm({
                            ...editForm,
                            requiredHeadcount: e.target.value,
                          })
                        }
                        required
                      />
                    </label>

                    <div className="action-row shift-form-submit">
                      <button type="submit" className="btn-primary">
                        Save
                      </button>
                      <button
                        type="button"
                        className="btn-secondary"
                        onClick={() => setEditingShiftId(null)}
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="shift-block">
                    <div className="shift-row-main">
                      <div>
                        <div className="title-row">
                          <strong>
                            {shift.shift_date} at {shift.start_time}
                          </strong>
                          <span className={getBadgeClass(shift.fill_state)}>
                            {shift.fill_state}
                          </span>
                        </div>
                        <p className="meta-text">
                          {shift.location} · {shift.duration_minutes} min ·{" "}
                          {shift.signup_count} / {shift.required_headcount} spots filled
                        </p>
                      </div>

                      <div className="action-row">
                        {!isCoordinator && !shift.is_closed && isSelfSignedUp && (
                          <button
                            type="button"
                            className="btn-danger-outline"
                            onClick={() => handleCancelSignup(shift.id)}
                          >
                            Cancel Signup
                          </button>
                        )}
                        {!isCoordinator &&
                          !shift.is_closed &&
                          !isSelfSignedUp &&
                          shift.fill_state !== "Filled" && (
                            <button
                              type="button"
                              className="btn-primary"
                              onClick={() => handleSignup(shift.id)}
                            >
                              Sign Up
                            </button>
                          )}

                        {isCoordinator && !shift.is_closed && (
                          <>
                            <button
                              type="button"
                              className="btn-secondary"
                              onClick={() => startEdit(shift)}
                            >
                              Edit
                            </button>
                            {hasShiftEnded(shift) && (
                              <button
                                type="button"
                                className="btn-secondary"
                                onClick={() => handleCloseShift(shift.id)}
                              >
                                Close Shift
                              </button>
                            )}
                            <button
                              type="button"
                              className="btn-danger-outline"
                              onClick={() => handleDeleteShift(shift.id)}
                            >
                              Delete
                            </button>
                          </>
                        )}

                        <button
                          type="button"
                          className="btn-secondary"
                          onClick={() =>
                            setOpenTimelineShiftId(
                              openTimelineShiftId === shift.id ? null : shift.id
                            )
                          }
                        >
                          {openTimelineShiftId === shift.id
                            ? "Hide Timeline"
                            : "Timeline"}
                        </button>
                      </div>
                    </div>

                    {signups.length > 0 && (
                      <div className="signup-roster">
                        <span className="meta-text">Signed up: </span>
                        {signups.map((s) => (
                          <span key={s.volunteer_id} className="signup-chip">
                            {s.name}
                            {isCoordinator && !shift.is_closed && (
                              <button
                                type="button"
                                className="chip-remove"
                                title="Cancel volunteer signup"
                                onClick={() =>
                                  handleCancelSignup(shift.id, s.volunteer_id)
                                }
                              >
                                ×
                              </button>
                            )}
                          </span>
                        ))}
                      </div>
                    )}

                    {isCoordinator &&
                      !shift.is_closed &&
                      shift.fill_state !== "Filled" &&
                      availableMembers.length > 0 && (
                        <div className="coordinator-signup-row">
                          <select
                            value={selectedVol}
                            onChange={(e) =>
                              setSelectedVolunteerByShift((prev) => ({
                                ...prev,
                                [shift.id]: e.target.value,
                              }))
                            }
                          >
                            <option value="">Assign a member...</option>
                            {availableMembers.map((m) => (
                              <option key={m.id} value={m.id}>
                                {m.name}
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            className="btn-secondary"
                            disabled={!selectedVol}
                            onClick={() => handleSignup(shift.id, selectedVol)}
                          >
                            Sign Up Volunteer
                          </button>
                        </div>
                      )}

                    {openTimelineShiftId === shift.id && (
                      <ShiftTimeline
                        shiftId={shift.id}
                        isCoordinator={isCoordinator}
                      />
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
