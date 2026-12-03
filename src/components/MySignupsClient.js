"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { CalendarDays, Clock, MapPin } from "lucide-react";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import Modal from "@/components/ui/Modal";
import { useToast } from "@/components/ui/Toast";

export default function MySignupsClient({ initialSignups = [] }) {
  const router = useRouter();
  const { showToast } = useToast();

  const [signups, setSignups] = useState(initialSignups);
  const [activeTab, setActiveTab] = useState("upcoming");
  const [confirmShift, setConfirmShift] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  const todayIso = new Date().toISOString().slice(0, 10);

  const upcomingSignups = signups.filter(
    (s) => !s.is_closed && s.shift_date >= todayIso
  );
  const pastSignups = signups.filter(
    (s) => s.is_closed || s.shift_date < todayIso
  );

  const displayed = activeTab === "upcoming" ? upcomingSignups : pastSignups;

  async function handleConfirmCancel() {
    if (!confirmShift) return;
    setCancelling(true);
    try {
      const res = await fetch(`/api/shifts/${confirmShift.id}/signups`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Could not cancel signup", "error");
        return;
      }

      setSignups((prev) => prev.filter((item) => item.id !== confirmShift.id));
      showToast("Signup cancelled.", "success");
      setConfirmShift(null);
      router.refresh();
    } catch {
      showToast("Network error while cancelling signup", "error");
    } finally {
      setCancelling(false);
    }
  }

  return (
    <div>
      <div className="dash-header">
        <div>
          <h1 className="dash-greeting">My Signups</h1>
          <p className="dash-subtitle">
            Manage your upcoming volunteer commitments and review past shifts.
          </p>
        </div>
        <Button variant="primary" href="/shifts">
          Browse Shifts
        </Button>
      </div>

      <div className="action-row section-gap">
        <Button
          variant={activeTab === "upcoming" ? "primary" : "secondary"}
          onClick={() => setActiveTab("upcoming")}
        >
          Upcoming ({upcomingSignups.length})
        </Button>
        <Button
          variant={activeTab === "past" ? "primary" : "secondary"}
          onClick={() => setActiveTab("past")}
        >
          Past ({pastSignups.length})
        </Button>
      </div>

      <Card>
        {displayed.length === 0 ? (
          <div className="empty-state-box">
            <div>
              {activeTab === "upcoming"
                ? "You have no upcoming signups."
                : "You have no past signups yet."}
            </div>
            {activeTab === "upcoming" && (
              <div style={{ marginTop: 12 }}>
                <Button variant="primary" size="sm" href="/shifts">
                  Find Shifts
                </Button>
              </div>
            )}
          </div>
        ) : (
          <div className="shift-list">
            {displayed.map((shift) => {
              const canCancel = !shift.is_closed && shift.shift_date >= todayIso;

              return (
                <div key={shift.id} className="shift-row">
                  <div className="shift-row-main">
                    <div>
                      <div className="title-row">
                        <Link href={`/programs/${shift.program_id}`}>
                          <strong>{shift.program_name}</strong>
                        </Link>
                        <Badge status={shift.fill_state} />
                        <Badge variant="Peach">Signed Up</Badge>
                      </div>
                      <div
                        className="meta-text"
                        style={{
                          display: "flex",
                          gap: 14,
                          flexWrap: "wrap",
                          marginTop: 6,
                        }}
                      >
                        <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                          <CalendarDays size={14} /> {shift.shift_date}
                        </span>
                        <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                          <Clock size={14} /> {shift.start_time} ({shift.duration_minutes} min)
                        </span>
                        <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                          <MapPin size={14} /> {shift.location}
                        </span>
                      </div>
                    </div>

                    <div className="action-row">
                      <Button
                        variant="secondary"
                        size="sm"
                        href={`/programs/${shift.program_id}`}
                      >
                        View Program
                      </Button>
                      {canCancel && (
                        <Button
                          variant="danger"
                          size="sm"
                          onClick={() => setConfirmShift(shift)}
                        >
                          Cancel Signup
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      <Modal
        isOpen={Boolean(confirmShift)}
        onClose={() => setConfirmShift(null)}
        title="Cancel Signup"
      >
        <p className="subtitle">
          Are you sure you want to cancel your signup for{" "}
          <strong>{confirmShift?.program_name}</strong> on{" "}
          <strong>{confirmShift?.shift_date}</strong> at{" "}
          <strong>{confirmShift?.start_time}</strong>?
        </p>
        <div className="action-row" style={{ justifyContent: "flex-end" }}>
          <Button variant="secondary" onClick={() => setConfirmShift(null)}>
            Keep Signup
          </Button>
          <Button
            variant="danger"
            loading={cancelling}
            onClick={handleConfirmCancel}
          >
            Yes, Cancel Signup
          </Button>
        </div>
      </Modal>
    </div>
  );
}
