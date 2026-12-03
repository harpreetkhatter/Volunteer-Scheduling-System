"use client";

import Link from "next/link";
import { useState } from "react";
import { History } from "lucide-react";
import Badge from "@/components/ui/Badge";
import Card from "@/components/ui/Card";

const EVENT_LABELS = {
  created: "Shift Created",
  signup: "Volunteer Signup",
  cancellation: "Signup Cancelled",
  fill_state_change: "Status Changed",
  note: "Coordinator Note",
};

function formatTimestamp(ts) {
  if (!ts) return "";
  return new Date(ts).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export default function ActivityHistoryClient({ events = [] }) {
  const [eventFilter, setEventFilter] = useState("");

  const filtered = eventFilter
    ? events.filter((item) => item.event_type === eventFilter)
    : events;

  return (
    <div>
      <div className="dash-header">
        <div>
          <h1 className="dash-greeting">Activity History</h1>
          <p className="dash-subtitle">
            Read-only audit log of shift creation, signups, cancellations, status changes, and notes.
          </p>
        </div>

        <label className="field" style={{ minWidth: 200 }}>
          <span className="meta-text">Filter by event</span>
          <select
            value={eventFilter}
            onChange={(e) => setEventFilter(e.target.value)}
          >
            <option value="">All Events</option>
            <option value="created">Shift Created</option>
            <option value="signup">Volunteer Signup</option>
            <option value="cancellation">Signup Cancelled</option>
            <option value="fill_state_change">Status Changed</option>
            <option value="note">Coordinator Note</option>
          </select>
        </label>
      </div>

      <Card>
        {filtered.length === 0 ? (
          <div className="empty-state-box">
            <History size={24} color="#778a99" style={{ marginBottom: 8 }} />
            <div>No activity history found.</div>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Event Type</th>
                  <th>Related Shift</th>
                  <th>Performed By</th>
                  <th>Previous Status</th>
                  <th>New Status</th>
                  <th>Date &amp; Time</th>
                  <th>Notes</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <Badge
                        variant={
                          item.event_type === "note"
                            ? "Peach"
                            : item.event_type === "cancellation"
                            ? "Urgent"
                            : "Open"
                        }
                      >
                        {EVENT_LABELS[item.event_type] || item.event_type}
                      </Badge>
                    </td>
                    <td>
                      <Link href={`/programs/${item.program_id}`}>
                        <strong>{item.program_name}</strong>
                      </Link>
                      <div className="meta-text">
                        {item.shift_date} at {item.start_time} &middot; {item.location}
                      </div>
                    </td>
                    <td>
                      <div>{item.actor_name}</div>
                      {item.target_user_name &&
                        item.target_user_name !== item.actor_name && (
                          <div className="meta-text">
                            For: {item.target_user_name}
                          </div>
                        )}
                    </td>
                    <td>
                      {item.old_state ? (
                        <Badge status={item.old_state} />
                      ) : (
                        <span className="meta-text">—</span>
                      )}
                    </td>
                    <td>
                      {item.new_state ? (
                        <Badge status={item.new_state} />
                      ) : (
                        <span className="meta-text">—</span>
                      )}
                    </td>
                    <td className="meta-text">{formatTimestamp(item.created_at)}</td>
                    <td>{item.note || <span className="meta-text">—</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
