"use client";

import { useEffect, useState } from "react";

function formatEventLabel(event) {
  if (event.event_type === "created") {
    return `Shift created by ${event.actor_name}`;
  }
  if (event.event_type === "signup") {
    const who = event.target_user_name || event.actor_name;
    return `Signup: ${who} (recorded by ${event.actor_name})`;
  }
  if (event.event_type === "cancellation") {
    const who = event.target_user_name || event.actor_name;
    return `Cancellation: ${who} (by ${event.actor_name})`;
  }
  if (event.event_type === "fill_state_change") {
    return `Fill state changed: ${event.old_state} → ${event.new_state}`;
  }
  if (event.event_type === "note") {
    return `Note by ${event.actor_name}: ${event.note}`;
  }
  return event.event_type;
}

export default function ShiftTimeline({ shiftId, isCoordinator }) {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);

  async function loadHistory() {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/shifts/${shiftId}/history`);
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not load timeline");
        return;
      }
      setEvents(data.events);
    } catch {
      setError("Network error while loading timeline");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadHistory();
  }, [shiftId]);

  async function handleAddNote(e) {
    e.preventDefault();
    if (!note.trim()) return;
    setError("");
    setSaving(true);
    try {
      const res = await fetch(`/api/shifts/${shiftId}/history`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ note }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not add note");
        return;
      }
      setNote("");
      await loadHistory();
    } catch {
      setError("Network error while adding note");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="timeline-box">
      {error && <div className="error-banner">{error}</div>}

      {loading ? (
        <p className="meta-text">Loading timeline...</p>
      ) : events.length === 0 ? (
        <p className="meta-text">No history events recorded yet.</p>
      ) : (
        <ul className="timeline-list">
          {events.map((ev) => (
            <li key={ev.id} className="timeline-item">
              <span>{formatEventLabel(ev)}</span>
              <span className="meta-text">
                {new Date(ev.created_at).toLocaleString()}
              </span>
            </li>
          ))}
        </ul>
      )}

      {isCoordinator && (
        <form onSubmit={handleAddNote} className="inline-form timeline-note-form">
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Add a permanent coordinator note..."
            required
          />
          <button type="submit" className="btn-secondary" disabled={saving}>
            {saving ? "Saving..." : "Add Note"}
          </button>
        </form>
      )}
    </div>
  );
}
