"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

export default function ProgramsClient({ user }) {
  const isCoordinator = user.role === "coordinator";
  const [programs, setPrograms] = useState([]);
  const [includeArchived, setIncludeArchived] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [creating, setCreating] = useState(false);

  async function loadPrograms(showArchived = includeArchived) {
    setLoading(true);
    setError("");
    try {
      const query = isCoordinator && showArchived ? "?includeArchived=true" : "";
      const res = await fetch(`/api/programs${query}`);
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not load programs");
        return;
      }
      setPrograms(data.programs);
    } catch {
      setError("Network error while loading programs");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadPrograms(includeArchived);
  }, [includeArchived]);

  async function handleCreate(e) {
    e.preventDefault();
    setError("");
    setCreating(true);
    try {
      const res = await fetch("/api/programs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, description }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not create program");
        return;
      }
      setName("");
      setDescription("");
      await loadPrograms(includeArchived);
    } catch {
      setError("Network error while creating program");
    } finally {
      setCreating(false);
    }
  }

  async function handleArchiveToggle(program) {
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
      await loadPrograms(includeArchived);
    } catch {
      setError("Network error while updating program");
    }
  }

  return (
    <main className="container">
      <div className="page-header">
        <div>
          <h1>{isCoordinator ? "Programs" : "My Programs"}</h1>
          <p className="subtitle">
            {isCoordinator
              ? "Create and manage volunteer programs and their members."
              : "Programs you belong to."}
          </p>
        </div>

        {isCoordinator && (
          <label className="checkbox-label">
            <input
              type="checkbox"
              checked={includeArchived}
              onChange={(e) => setIncludeArchived(e.target.checked)}
            />
            <span>Show archived programs</span>
          </label>
        )}
      </div>

      {error && <div className="error-banner">{error}</div>}

      {isCoordinator && (
        <section className="card section-gap">
          <h2>Create a Program</h2>
          <form onSubmit={handleCreate} className="form-stack">
            <label className="field">
              <span>Program name</span>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Community Food Pantry"
                required
              />
            </label>

            <label className="field">
              <span>Description</span>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Brief summary of the program and what volunteers do"
              />
            </label>

            <div>
              <button type="submit" className="btn-primary" disabled={creating}>
                {creating ? "Creating..." : "Create Program"}
              </button>
            </div>
          </form>
        </section>
      )}

      {loading ? (
        <p className="subtitle">Loading programs...</p>
      ) : programs.length === 0 ? (
        <div className="card">
          <p className="subtitle">
            {isCoordinator
              ? "No programs found yet. Create your first program above."
              : "You are not assigned to any programs yet. Ask a coordinator to add you."}
          </p>
        </div>
      ) : (
        <div className="card-grid">
          {programs.map((program) => (
            <div key={program.id} className="card program-card">
              <div className="program-card-header">
                <h3>
                  <Link href={`/programs/${program.id}`}>{program.name}</Link>
                </h3>
                {program.is_archived && (
                  <span className="badge badge-muted">Archived</span>
                )}
              </div>

              <p className="program-desc">
                {program.description || "No description provided."}
              </p>

              <div className="program-card-footer">
                <span className="meta-text">
                  {program.member_count} volunteer{program.member_count === 1 ? "" : "s"}
                </span>

                <div className="action-row">
                  <Link href={`/programs/${program.id}`} className="btn-secondary">
                    Open
                  </Link>
                  {isCoordinator && (
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => handleArchiveToggle(program)}
                    >
                      {program.is_archived ? "Restore" : "Archive"}
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}
