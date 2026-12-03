"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  Archive,
  ArrowLeft,
  Download,
  Pencil,
  RotateCcw,
  UserPlus,
} from "lucide-react";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import Modal from "@/components/ui/Modal";
import { useToast } from "@/components/ui/Toast";
import ProgramShifts from "./ProgramShifts";

export default function ProgramDetailClient({ programId, user }) {
  const isCoordinator = user.role === "coordinator";
  const { showToast } = useToast();

  const [program, setProgram] = useState(null);
  const [members, setMembers] = useState([]);
  const [allVolunteers, setAllVolunteers] = useState([]);
  const [selectedVolunteerId, setSelectedVolunteerId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [editing, setEditing] = useState(false);
  const [editName, setEditName] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [saving, setSaving] = useState(false);

  const [confirmRemove, setConfirmRemove] = useState(null);

  async function loadProgram() {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/programs/${programId}`);
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not load program");
        return;
      }
      setProgram(data.program);
      setMembers(data.members || []);
      setEditName(data.program.name);
      setEditDescription(data.program.description || "");
    } catch {
      setError("Network error while loading program");
    } finally {
      setLoading(false);
    }
  }

  async function loadVolunteers() {
    if (!isCoordinator) return;
    try {
      const res = await fetch("/api/users?role=volunteer");
      if (res.ok) {
        const data = await res.json();
        setAllVolunteers(data.users || []);
      }
    } catch {
      // Ignore background list failure
    }
  }

  useEffect(() => {
    loadProgram();
    loadVolunteers();
  }, [programId]);

  async function handleSaveEdit(e) {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      const res = await fetch(`/api/programs/${programId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: editName.trim(),
          description: editDescription.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Could not update program", "error");
        return;
      }
      setProgram(data.program);
      setEditing(false);
      showToast("Program updated.", "success");
    } catch {
      showToast("Network error while saving changes", "error");
    } finally {
      setSaving(false);
    }
  }

  async function handleArchiveToggle() {
    if (!program) return;
    const action = program.is_archived ? "restore" : "archive";
    try {
      const res = await fetch(`/api/programs/${program.id}/${action}`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || `Could not ${action} program`, "error");
        return;
      }
      setProgram(data.program);
      showToast(
        program.is_archived ? "Program restored." : "Program archived.",
        "success"
      );
    } catch {
      showToast("Network error while updating archive status", "error");
    }
  }

  async function handleAddMember(e) {
    e.preventDefault();
    if (!selectedVolunteerId) return;
    try {
      const res = await fetch(`/api/programs/${programId}/members`, {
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
      showToast("Volunteer added to program.", "success");
      await loadProgram();
    } catch {
      showToast("Network error while adding volunteer", "error");
    }
  }

  async function handleRemoveMember(volunteer) {
    try {
      const res = await fetch(
        `/api/programs/${programId}/members?volunteerId=${volunteer.id}`,
        { method: "DELETE" }
      );
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Could not remove volunteer", "error");
        return;
      }
      setConfirmRemove(null);
      showToast(`Removed ${volunteer.name} from program.`, "success");
      await loadProgram();
    } catch {
      showToast("Network error while removing volunteer", "error");
    }
  }

  if (loading) {
    return (
      <Card>
        <div className="empty-state-box">Loading program details...</div>
      </Card>
    );
  }

  if (!program) {
    return (
      <div>
        <div className="error-banner">{error || "Program not found"}</div>
        <Button variant="secondary" href="/programs">
          Back to Programs
        </Button>
      </div>
    );
  }

  const memberIds = new Set(members.map((m) => m.id));
  const availableVolunteers = allVolunteers.filter((v) => !memberIds.has(v.id));

  return (
    <div>
      <div className="breadcrumb">
        <Link
          href="/programs"
          style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
        >
          <ArrowLeft size={15} />
          Back to Programs
        </Link>
      </div>

      {error && <div className="error-banner">{error}</div>}

      <div className="section-gap">
        <Card>
          <div className="page-header" style={{ marginBottom: 0 }}>
            <div>
              <div className="title-row">
                <h1 className="dash-greeting" style={{ marginBottom: 0 }}>
                  {program.name}
                </h1>
                {program.is_archived ? (
                  <Badge status="Archived" />
                ) : (
                  <Badge variant="Filled">Active</Badge>
                )}
              </div>
              <p className="subtitle" style={{ marginTop: 8, marginBottom: 0 }}>
                {program.description || "No description provided."}
              </p>
            </div>

            {isCoordinator && (
              <div className="action-row">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setEditing(!editing)}
                >
                  <Pencil size={14} />
                  {editing ? "Cancel Edit" : "Edit"}
                </Button>
                <Button
                  variant={program.is_archived ? "peach" : "secondary"}
                  size="sm"
                  onClick={handleArchiveToggle}
                >
                  {program.is_archived ? (
                    <>
                      <RotateCcw size={14} /> Restore
                    </>
                  ) : (
                    <>
                      <Archive size={14} /> Archive
                    </>
                  )}
                </Button>
              </div>
            )}
          </div>

          {isCoordinator && editing && (
            <form onSubmit={handleSaveEdit} className="form-stack edit-box">
              <label className="field">
                <span>Program name</span>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  required
                />
              </label>
              <label className="field">
                <span>Description</span>
                <textarea
                  rows={2}
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                />
              </label>
              <div className="action-row">
                <Button type="submit" variant="primary" loading={saving}>
                  Save Changes
                </Button>
              </div>
            </form>
          )}
        </Card>
      </div>

      <div className="section-gap">
        <Card
          title={`Volunteer Members (${members.length})`}
          action={
            isCoordinator && (
              <a
                href={`/api/programs/${programId}/roster.csv`}
                className="vh-btn vh-btn-secondary vh-btn-sm"
              >
                <Download size={14} />
                Export Roster CSV
              </a>
            )
          }
        >
          {isCoordinator && (
            <form onSubmit={handleAddMember} className="inline-form">
              <select
                value={selectedVolunteerId}
                onChange={(e) => setSelectedVolunteerId(e.target.value)}
              >
                <option value="">Select a volunteer to add...</option>
                {availableVolunteers.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name} ({v.email})
                  </option>
                ))}
              </select>
              <Button
                type="submit"
                variant="primary"
                disabled={!selectedVolunteerId}
              >
                <UserPlus size={15} />
                Add Volunteer
              </Button>
            </form>
          )}

          {members.length === 0 ? (
            <div className="empty-state-box">
              No volunteers assigned to this program yet.
            </div>
          ) : (
            <ul className="member-list">
              {members.map((member) => (
                <li key={member.id} className="member-row">
                  <div>
                    <strong>{member.name}</strong>{" "}
                    <span className="meta-text">({member.email})</span>
                  </div>
                  {isCoordinator && (
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => setConfirmRemove(member)}
                    >
                      Remove
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <ProgramShifts
        programId={programId}
        currentUser={user}
        members={members}
      />

      <Modal
        isOpen={Boolean(confirmRemove)}
        onClose={() => setConfirmRemove(null)}
        title="Remove Volunteer"
      >
        <p className="subtitle">
          Remove <strong>{confirmRemove?.name}</strong> from{" "}
          <strong>{program.name}</strong>?
        </p>
        <div className="action-row" style={{ justifyContent: "flex-end" }}>
          <Button variant="secondary" onClick={() => setConfirmRemove(null)}>
            Cancel
          </Button>
          <Button
            variant="danger"
            onClick={() => handleRemoveMember(confirmRemove)}
          >
            Remove
          </Button>
        </div>
      </Modal>
    </div>
  );
}
