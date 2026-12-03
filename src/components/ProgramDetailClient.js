"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import ProgramShifts from "./ProgramShifts";

export default function ProgramDetailClient({ programId, user }) {
  const isCoordinator = user.role === "coordinator";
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
      setMembers(data.members);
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
        setAllVolunteers(data.users);
      }
    } catch {
      // Ignore background list failure; main error banner handles user actions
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
          name: editName,
          description: editDescription,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not update program");
        return;
      }
      setProgram(data.program);
      setEditing(false);
    } catch {
      setError("Network error while saving changes");
    } finally {
      setSaving(false);
    }
  }

  async function handleArchiveToggle() {
    if (!program) return;
    setError("");
    const action = program.is_archived ? "restore" : "archive";
    try {
      const res = await fetch(`/api/programs/${program.id}/${action}`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || `Could not ${action} program`);
        return;
      }
      setProgram(data.program);
    } catch {
      setError("Network error while updating archive status");
    }
  }

  async function handleAddMember(e) {
    e.preventDefault();
    if (!selectedVolunteerId) return;
    setError("");
    try {
      const res = await fetch(`/api/programs/${programId}/members`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ volunteerId: Number(selectedVolunteerId) }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not add volunteer");
        return;
      }
      setSelectedVolunteerId("");
      await loadProgram();
    } catch {
      setError("Network error while adding volunteer");
    }
  }

  async function handleRemoveMember(volunteerId) {
    setError("");
    try {
      const res = await fetch(
        `/api/programs/${programId}/members?volunteerId=${volunteerId}`,
        { method: "DELETE" }
      );
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not remove volunteer");
        return;
      }
      await loadProgram();
    } catch {
      setError("Network error while removing volunteer");
    }
  }

  if (loading) {
    return (
      <main className="container">
        <p className="subtitle">Loading program...</p>
      </main>
    );
  }

  if (!program) {
    return (
      <main className="container">
        <div className="error-banner">{error || "Program not found"}</div>
        <Link href="/programs" className="btn-secondary">
          Back to Programs
        </Link>
      </main>
    );
  }

  const memberIds = new Set(members.map((m) => m.id));
  const availableVolunteers = allVolunteers.filter((v) => !memberIds.has(v.id));

  return (
    <main className="container">
      <div className="breadcrumb">
        <Link href="/programs">← Back to Programs</Link>
      </div>

      {error && <div className="error-banner">{error}</div>}

      <section className="card section-gap">
        <div className="page-header">
          <div>
            <div className="title-row">
              <h1>{program.name}</h1>
              {program.is_archived && (
                <span className="badge badge-muted">Archived</span>
              )}
            </div>
            <p className="subtitle">
              {program.description || "No description provided."}
            </p>
          </div>

          {isCoordinator && (
            <div className="action-row">
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setEditing(!editing)}
              >
                {editing ? "Cancel Edit" : "Edit"}
              </button>
              <button
                type="button"
                className="btn-secondary"
                onClick={handleArchiveToggle}
              >
                {program.is_archived ? "Restore" : "Archive"}
              </button>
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
            <div>
              <button type="submit" className="btn-primary" disabled={saving}>
                {saving ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </form>
        )}
      </section>

      <section className="card section-gap">
        <div className="page-header">
          <h2>Volunteer Members ({members.length})</h2>
          {isCoordinator && (
            <a
              href={`/api/programs/${programId}/roster.csv`}
              className="btn-secondary"
            >
              Export Roster CSV
            </a>
          )}
        </div>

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
            <button
              type="submit"
              className="btn-primary"
              disabled={!selectedVolunteerId}
            >
              Add Volunteer
            </button>
          </form>
        )}

        {members.length === 0 ? (
          <p className="subtitle">No volunteers assigned to this program yet.</p>
        ) : (
          <ul className="member-list">
            {members.map((member) => (
              <li key={member.id} className="member-row">
                <div>
                  <strong>{member.name}</strong>{" "}
                  <span className="meta-text">({member.email})</span>
                </div>
                {isCoordinator && (
                  <button
                    type="button"
                    className="btn-danger-outline"
                    onClick={() => handleRemoveMember(member.id)}
                  >
                    Remove
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <ProgramShifts
        programId={programId}
        currentUser={user}
        members={members}
      />
    </main>
  );
}
