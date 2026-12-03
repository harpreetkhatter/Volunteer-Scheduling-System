"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  ArrowLeft,
  CalendarDays,
  Clock,
  Lock,
  MapPin,
  Pencil,
  Trash2,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import Modal from "@/components/ui/Modal";
import { useToast } from "@/components/ui/Toast";
import ShiftTimeline from "@/components/ShiftTimeline";
import { hasShiftEnded } from "@/lib/shift-utils";

export default function ShiftDetailClient({
  user,
  initialShift,
  initialRoster = [],
  programMembers = [],
}) {
  const router = useRouter();
  const { showToast } = useToast();
  const isCoordinator = user.role === "coordinator";
  const isVolunteer = user.role === "volunteer";

  const [shift, setShift] = useState(initialShift);
  const [roster, setRoster] = useState(initialRoster);
  const [timelineKey, setTimelineKey] = useState(0);

  const [selectedVolunteerId, setSelectedVolunteerId] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [editOpen, setEditOpen] = useState(false);
  const [editDate, setEditDate] = useState(initialShift.shift_date);
  const [editStartTime, setEditStartTime] = useState(initialShift.start_time);
  const [editDuration, setEditDuration] = useState(initialShift.duration_minutes);
  const [editLocation, setEditLocation] = useState(initialShift.location);
  const [editHeadcount, setEditHeadcount] = useState(
    initialShift.required_headcount
  );

  const [confirmClose, setConfirmClose] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const remainingSpots = Math.max(0, shift.required_headcount - roster.length);
  const isSignedUp = roster.some((m) => m.volunteer_id === user.id);

  const signedUpIds = new Set(roster.map((m) => m.volunteer_id));
  const availableMembers = programMembers.filter(
    (m) => !signedUpIds.has(m.id)
  );

  async function handleVolunteerSignup() {
    setSubmitting(true);
    try {
      const res = await fetch(`/api/shifts/${shift.id}/signups`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Could not sign up for shift", "error");
        return;
      }
      showToast("Signed up for shift.", "success");
      setTimelineKey((k) => k + 1);
      router.refresh();
    } catch {
      showToast("Network error while signing up", "error");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleVolunteerCancel() {
    setSubmitting(true);
    try {
      const res = await fetch(`/api/shifts/${shift.id}/signups`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Could not cancel signup", "error");
        return;
      }
      showToast("Signup cancelled.", "success");
      setTimelineKey((k) => k + 1);
      router.refresh();
    } catch {
      showToast("Network error while cancelling signup", "error");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCoordinatorAdd(event) {
    event.preventDefault();
    if (!selectedVolunteerId) return;
    setSubmitting(true);
    try {
      const res = await fetch(`/api/shifts/${shift.id}/signups`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ volunteerId: Number(selectedVolunteerId) }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Could not add volunteer", "error");
        return;
      }
      setSelectedVolunteerId("");
      showToast("Volunteer added to shift.", "success");
      setTimelineKey((k) => k + 1);
      router.refresh();
    } catch {
      showToast("Network error while adding volunteer", "error");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCoordinatorRemove(volunteerId, volunteerName) {
    try {
      const res = await fetch(
        `/api/shifts/${shift.id}/signups?volunteerId=${volunteerId}`,
        { method: "DELETE" }
      );
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Could not remove volunteer", "error");
        return;
      }
      setRoster((prev) => prev.filter((m) => m.volunteer_id !== volunteerId));
      setShift((prev) => ({
        ...prev,
        fill_state: data.fill_state || prev.fill_state,
      }));
      showToast(`Removed ${volunteerName} from shift.`, "success");
      setTimelineKey((k) => k + 1);
      router.refresh();
    } catch {
      showToast("Network error while removing volunteer", "error");
    }
  }

  async function handleEditSave(event) {
    event.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch(`/api/shifts/${shift.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          shiftDate: editDate,
          startTime: editStartTime,
          durationMinutes: Number(editDuration),
          location: editLocation.trim(),
          requiredHeadcount: Number(editHeadcount),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Could not update shift", "error");
        return;
      }
      setShift((prev) => ({
        ...prev,
        ...data.shift,
      }));
      setEditOpen(false);
      showToast("Shift updated.", "success");
      router.refresh();
    } catch {
      showToast("Network error while updating shift", "error");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCloseShift() {
    setSubmitting(true);
    try {
      const res = await fetch(`/api/shifts/${shift.id}/close`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Could not close shift", "error");
        return;
      }
      setShift((prev) => ({
        ...prev,
        is_closed: true,
        fill_state: "Closed",
      }));
      setConfirmClose(false);
      showToast("Shift closed.", "success");
      setTimelineKey((k) => k + 1);
      router.refresh();
    } catch {
      showToast("Network error while closing shift", "error");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDeleteShift() {
    setSubmitting(true);
    try {
      const res = await fetch(`/api/shifts/${shift.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Could not delete shift", "error");
        return;
      }
      showToast("Shift deleted.", "success");
      router.push("/shifts");
      router.refresh();
    } catch {
      showToast("Network error while deleting shift", "error");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div>
      <div className="breadcrumb">
        <Link
          href="/shifts"
          style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
        >
          <ArrowLeft size={15} />
          Back to All Shifts
        </Link>
      </div>

      <div className="section-gap">
        <Card>
          <div className="page-header" style={{ marginBottom: 14 }}>
            <div>
              <div className="title-row">
                <h1 className="dash-greeting" style={{ marginBottom: 0 }}>
                  <Link href={`/programs/${shift.program_id}`}>
                    {shift.program_name}
                  </Link>
                </h1>
                <Badge status={shift.fill_state} />
              </div>
              {shift.program_description && (
                <p className="subtitle" style={{ marginTop: 6, marginBottom: 0 }}>
                  {shift.program_description}
                </p>
              )}
            </div>

            <div className="action-row">
              {isVolunteer && !shift.is_closed && isSignedUp && (
                <Button
                  variant="danger"
                  loading={submitting}
                  onClick={handleVolunteerCancel}
                >
                  Cancel Signup
                </Button>
              )}
              {isVolunteer &&
                !shift.is_closed &&
                !isSignedUp &&
                shift.fill_state !== "Filled" && (
                  <Button
                    variant="primary"
                    loading={submitting}
                    onClick={handleVolunteerSignup}
                  >
                    Sign Up
                  </Button>
                )}

              {isCoordinator && !shift.is_closed && (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setEditOpen(true)}
                >
                  <Pencil size={14} /> Edit
                </Button>
              )}
              {isCoordinator && !shift.is_closed && hasShiftEnded(shift) && (
                <Button
                  variant="peach"
                  size="sm"
                  onClick={() => setConfirmClose(true)}
                >
                  <Lock size={14} /> Close Shift
                </Button>
              )}
              {isCoordinator && (
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => setConfirmDelete(true)}
                >
                  <Trash2 size={14} /> Delete
                </Button>
              )}
            </div>
          </div>

          <div className="dash-stats-grid" style={{ marginBottom: 0 }}>
            <div className="program-overview-item">
              <div className="meta-text" style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <CalendarDays size={14} /> Date &amp; Time
              </div>
              <div style={{ fontWeight: 600, marginTop: 4 }}>
                {shift.shift_date} at {shift.start_time}
              </div>
            </div>

            <div className="program-overview-item">
              <div className="meta-text" style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <Clock size={14} /> Duration
              </div>
              <div style={{ fontWeight: 600, marginTop: 4 }}>
                {shift.duration_minutes} minutes
              </div>
            </div>

            <div className="program-overview-item">
              <div className="meta-text" style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <MapPin size={14} /> Location
              </div>
              <div style={{ fontWeight: 600, marginTop: 4 }}>
                {shift.location}
              </div>
            </div>

            <div className="program-overview-item">
              <div className="meta-text" style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <Users size={14} /> Staffing
              </div>
              <div style={{ fontWeight: 600, marginTop: 4 }}>
                {roster.length} / {shift.required_headcount} signed up ({remainingSpots} left)
              </div>
            </div>
          </div>
        </Card>
      </div>

      <div className="dash-grid-equal">
        <Card
          title={`Volunteer Roster (${roster.length}/${shift.required_headcount})`}
          subtitle="Volunteers currently registered for this shift"
        >
          {isCoordinator && !shift.is_closed && (
            <form onSubmit={handleCoordinatorAdd} className="inline-form">
              <select
                value={selectedVolunteerId}
                onChange={(e) => setSelectedVolunteerId(e.target.value)}
              >
                <option value="">Add a program member...</option>
                {availableMembers.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} ({m.email})
                  </option>
                ))}
              </select>
              <Button
                type="submit"
                variant="primary"
                size="sm"
                disabled={!selectedVolunteerId}
                loading={submitting}
              >
                <UserPlus size={14} /> Add
              </Button>
            </form>
          )}

          {roster.length === 0 ? (
            <div className="empty-state-box">No volunteers signed up yet.</div>
          ) : (
            <ul className="member-list">
              {roster.map((member) => (
                <li key={member.volunteer_id} className="member-row">
                  <div>
                    <strong>{member.volunteer_name}</strong>
                    <div className="meta-text">{member.volunteer_email}</div>
                  </div>
                  {isCoordinator && !shift.is_closed && (
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() =>
                        handleCoordinatorRemove(
                          member.volunteer_id,
                          member.volunteer_name
                        )
                      }
                    >
                      <X size={14} /> Remove
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card
          title="Activity Timeline"
          subtitle="Permanent read-only log of shift events"
        >
          <ShiftTimeline
            key={timelineKey}
            shiftId={shift.id}
            isCoordinator={isCoordinator}
          />
        </Card>
      </div>

      <Modal
        isOpen={editOpen}
        onClose={() => setEditOpen(false)}
        title="Edit Shift"
      >
        <form onSubmit={handleEditSave} className="form-stack">
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <label className="field">
              <span>Date</span>
              <input
                type="date"
                value={editDate}
                onChange={(e) => setEditDate(e.target.value)}
                required
              />
            </label>
            <label className="field">
              <span>Start Time</span>
              <input
                type="time"
                value={editStartTime}
                onChange={(e) => setEditStartTime(e.target.value)}
                required
              />
            </label>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <label className="field">
              <span>Duration (minutes)</span>
              <input
                type="number"
                min={15}
                step={15}
                value={editDuration}
                onChange={(e) => setEditDuration(e.target.value)}
                required
              />
            </label>
            <label className="field">
              <span>Required Volunteers</span>
              <input
                type="number"
                min={1}
                value={editHeadcount}
                onChange={(e) => setEditHeadcount(e.target.value)}
                required
              />
            </label>
          </div>

          <label className="field">
            <span>Location</span>
            <input
              type="text"
              value={editLocation}
              onChange={(e) => setEditLocation(e.target.value)}
              required
            />
          </label>

          <div className="action-row" style={{ justifyContent: "flex-end" }}>
            <Button variant="secondary" onClick={() => setEditOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={submitting}>
              Save Changes
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={confirmClose}
        onClose={() => setConfirmClose(false)}
        title="Close Shift"
      >
        <p className="subtitle">
          Closing this shift will lock out any further signups or cancellations. Continue?
        </p>
        <div className="action-row" style={{ justifyContent: "flex-end" }}>
          <Button variant="secondary" onClick={() => setConfirmClose(false)}>
            Cancel
          </Button>
          <Button
            variant="primary"
            loading={submitting}
            onClick={handleCloseShift}
          >
            Close Shift
          </Button>
        </div>
      </Modal>

      <Modal
        isOpen={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        title="Delete Shift"
      >
        <p className="subtitle">
          Are you sure you want to permanently delete this shift on{" "}
          <strong>{shift.shift_date}</strong>?
        </p>
        <div className="action-row" style={{ justifyContent: "flex-end" }}>
          <Button variant="secondary" onClick={() => setConfirmDelete(false)}>
            Cancel
          </Button>
          <Button
            variant="danger"
            loading={submitting}
            onClick={handleDeleteShift}
          >
            Delete Shift
          </Button>
        </div>
      </Modal>
    </div>
  );
}
