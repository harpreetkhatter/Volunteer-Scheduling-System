"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Archive, FolderKanban, FolderPlus, RotateCcw, Users } from "lucide-react";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import Modal from "@/components/ui/Modal";
import { useToast } from "@/components/ui/Toast";

export default function ProgramsClient({ user }) {
  const isCoordinator = user.role === "coordinator";
  const { showToast } = useToast();

  const [programs, setPrograms] = useState([]);
  const [includeArchived, setIncludeArchived] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState("");

  const [confirmArchive, setConfirmArchive] = useState(null);
  const [updatingArchive, setUpdatingArchive] = useState(false);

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
      setPrograms(data.programs || []);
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
    setCreateError("");
    if (!name.trim()) {
      setCreateError("Program name is required.");
      return;
    }

    setCreating(true);
    try {
      const res = await fetch("/api/programs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          description: description.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setCreateError(data.error || "Could not create program");
        return;
      }

      showToast(`Program "${data.program.name}" created.`, "success");
      setName("");
      setDescription("");
      setCreateOpen(false);
      await loadPrograms(includeArchived);
    } catch {
      setCreateError("Network error while creating program");
    } finally {
      setCreating(false);
    }
  }

  async function handleArchiveAction(program) {
    const action = program.is_archived ? "restore" : "archive";
    setUpdatingArchive(true);
    try {
      const res = await fetch(`/api/programs/${program.id}/${action}`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || `Could not ${action} program`, "error");
        return;
      }
      showToast(
        program.is_archived
          ? `Restored "${program.name}".`
          : `Archived "${program.name}".`,
        "success"
      );
      setConfirmArchive(null);
      await loadPrograms(includeArchived);
    } catch {
      showToast("Network error while updating program", "error");
    } finally {
      setUpdatingArchive(false);
    }
  }

  return (
    <div>
      <div className="dash-header">
        <div>
          <h1 className="dash-greeting">
            {isCoordinator ? "Programs" : "My Programs"}
          </h1>
          <p className="dash-subtitle">
            {isCoordinator
              ? "Create and manage volunteer programs, members, and shift schedules."
              : "Programs you are currently assigned to."}
          </p>
        </div>

        <div className="action-row" style={{ alignItems: "center" }}>
          {isCoordinator && (
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={includeArchived}
                onChange={(e) => setIncludeArchived(e.target.checked)}
              />
              <span>Show archived</span>
            </label>
          )}
          {isCoordinator && (
            <Button
              variant="primary"
              onClick={() => {
                setCreateError("");
                setCreateOpen(true);
              }}
            >
              <FolderPlus size={16} />
              Create Program
            </Button>
          )}
        </div>
      </div>

      {error && <div className="error-banner">{error}</div>}

      {loading ? (
        <Card>
          <div className="empty-state-box">Loading programs...</div>
        </Card>
      ) : programs.length === 0 ? (
        <Card>
          <div className="empty-state-box">
            <FolderKanban size={26} color="#778a99" style={{ marginBottom: 8 }} />
            <div>
              {isCoordinator
                ? "No programs found yet. Create your first program to get started."
                : "You are not assigned to any programs yet. Ask a coordinator to add you."}
            </div>
          </div>
        </Card>
      ) : (
        <div className="card-grid">
          {programs.map((program) => (
            <div key={program.id} className="vh-card program-card">
              <div>
                <div className="program-card-header">
                  <h3 style={{ marginBottom: 6 }}>
                    <Link href={`/programs/${program.id}`}>{program.name}</Link>
                  </h3>
                  {program.is_archived ? (
                    <Badge status="Archived" />
                  ) : (
                    <Badge variant="Filled">Active</Badge>
                  )}
                </div>

                <p className="program-desc">
                  {program.description || "No description provided."}
                </p>
              </div>

              <div className="program-card-footer">
                <span
                  className="meta-text"
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                    whiteSpace: "nowrap",
                  }}
                >
                  <Users size={14} style={{ flexShrink: 0 }} />
                  <span>
                    {program.member_count}{" "}
                    {program.member_count === 1 ? "volunteer" : "volunteers"}
                  </span>
                </span>

                <div className="action-row" style={{ flexWrap: "nowrap" }}>
                  <Button
                    variant="secondary"
                    size="sm"
                    href={`/programs/${program.id}`}
                  >
                    View details
                  </Button>
                  {isCoordinator && (
                    <Button
                      variant={program.is_archived ? "peach" : "secondary"}
                      size="sm"
                      onClick={() => {
                        if (program.is_archived) {
                          handleArchiveAction(program);
                        } else {
                          setConfirmArchive(program);
                        }
                      }}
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
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create Program"
      >
        {createError && <div className="error-banner">{createError}</div>}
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
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Brief summary of the program and what volunteers do"
            />
          </label>
          <div className="action-row" style={{ justifyContent: "flex-end" }}>
            <Button variant="secondary" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={creating}>
              Create Program
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={Boolean(confirmArchive)}
        onClose={() => setConfirmArchive(null)}
        title="Archive Program"
      >
        <p className="subtitle">
          Are you sure you want to archive <strong>{confirmArchive?.name}</strong>?
          Archived programs are hidden from default views, but their shifts and history are preserved.
        </p>
        <div className="action-row" style={{ justifyContent: "flex-end" }}>
          <Button variant="secondary" onClick={() => setConfirmArchive(null)}>
            Cancel
          </Button>
          <Button
            variant="danger"
            loading={updatingArchive}
            onClick={() => handleArchiveAction(confirmArchive)}
          >
            Archive Program
          </Button>
        </div>
      </Modal>
    </div>
  );
}
