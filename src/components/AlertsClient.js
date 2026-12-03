"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

export default function AlertsClient() {
  const router = useRouter();
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadAlerts() {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/alerts");
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not load alerts");
        return;
      }
      setAlerts(data.alerts);
    } catch {
      setError("Network error while loading alerts");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAlerts();
  }, []);

  async function handleDismiss(shiftId) {
    setError("");
    try {
      const res = await fetch(`/api/alerts/${shiftId}/dismiss`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not dismiss alert");
        return;
      }
      await loadAlerts();
      router.refresh();
    } catch {
      setError("Network error while dismissing alert");
    }
  }

  return (
    <main className="container">
      <div className="page-header">
        <div>
          <h1>Understaffed Shift Alerts</h1>
          <p className="subtitle">
            Shifts within the next 3 days that are still Open or Partially Filled.
          </p>
        </div>
      </div>

      {error && <div className="error-banner">{error}</div>}

      <section className="card">
        {loading ? (
          <p className="subtitle">Loading alerts...</p>
        ) : alerts.length === 0 ? (
          <p className="subtitle">
            No understaffed shifts in the next 3 days.
          </p>
        ) : (
          <div className="shift-list">
            {alerts.map((shift) => (
              <div key={shift.id} className="shift-row">
                <div className="shift-row-main">
                  <div>
                    <div className="title-row">
                      <Link href={`/programs/${shift.program_id}`}>
                        <strong>{shift.program_name}</strong>
                      </Link>
                      <span
                        className={
                          shift.fill_state === "Open"
                            ? "badge badge-open"
                            : "badge badge-partial"
                        }
                      >
                        {shift.fill_state}
                      </span>
                    </div>
                    <p className="meta-text">
                      {shift.shift_date} at {shift.start_time} ·{" "}
                      {shift.location} · {shift.signup_count} /{" "}
                      {shift.required_headcount} spots filled
                    </p>
                  </div>

                  <div className="action-row">
                    <Link
                      href={`/programs/${shift.program_id}`}
                      className="btn-secondary"
                    >
                      Open Program
                    </Link>
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => handleDismiss(shift.id)}
                    >
                      Dismiss
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
