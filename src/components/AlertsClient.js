"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import { useToast } from "@/components/ui/Toast";

export default function AlertsClient({ userRole = "volunteer" }) {
  const router = useRouter();
  const { showToast } = useToast();
  const isCoordinator = userRole === "coordinator";

  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [dismissingId, setDismissingId] = useState(null);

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
      setAlerts(data.alerts || []);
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
    setDismissingId(shiftId);
    setError("");
    try {
      const res = await fetch(`/api/alerts/${shiftId}/dismiss`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Could not dismiss alert", "error");
        return;
      }
      showToast("Alert dismissed.", "success");
      await loadAlerts();
      router.refresh();
    } catch {
      showToast("Network error while dismissing alert", "error");
    } finally {
      setDismissingId(null);
    }
  }

  return (
    <div>
      <div className="dash-header">
        <div>
          <h1 className="dash-greeting">Understaffed Shift Alerts</h1>
          <p className="dash-subtitle">
            {isCoordinator
              ? "Shifts within the next 3 days that are still Open or Partially Filled."
              : "Upcoming shifts in your programs within the next 3 days that still need volunteers."}
          </p>
        </div>
      </div>

      {error && <div className="error-banner">{error}</div>}

      <Card>
        {loading ? (
          <div className="empty-state-box">Loading alerts...</div>
        ) : alerts.length === 0 ? (
          <div className="empty-state-box">
            <CheckCircle2 size={26} color="#15803d" style={{ marginBottom: 8 }} />
            <div>No understaffed shifts in the next 3 days.</div>
          </div>
        ) : (
          <div className="understaffed-list">
            {alerts.map((shift) => {
              const remaining = Math.max(
                0,
                shift.required_headcount - shift.signup_count
              );

              return (
                <div key={shift.id} className="understaffed-item">
                  <div>
                    <div className="title-row">
                      <AlertTriangle size={16} color="#b91c1c" />
                      <strong>{shift.program_name}</strong>
                      <Badge status={shift.fill_state} />
                      <Badge variant="Urgent">
                        {remaining} {remaining === 1 ? "spot" : "spots"} left
                      </Badge>
                    </div>
                    <p className="understaffed-meta" style={{ marginTop: 4 }}>
                      {shift.shift_date} at {shift.start_time} &middot;{" "}
                      {shift.duration_minutes} min &middot; {shift.location}
                    </p>
                    <p className="understaffed-meta">
                      {shift.signup_count} / {shift.required_headcount} volunteers signed up
                    </p>
                  </div>

                  <div className="action-row">
                    <Button
                      variant="secondary"
                      size="sm"
                      href={`/programs/${shift.program_id}`}
                    >
                      View Program
                    </Button>
                    {isCoordinator && (
                      <Button
                        variant="danger"
                        size="sm"
                        loading={dismissingId === shift.id}
                        onClick={() => handleDismiss(shift.id)}
                      >
                        Dismiss
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>
    </div>
  );
}
