"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Search, UserPlus, Users, X } from "lucide-react";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import Modal from "@/components/ui/Modal";
import { useToast } from "@/components/ui/Toast";

export default function VolunteersClient({
  initialVolunteers = [],
  programs = [],
}) {
  const router = useRouter();
  const { showToast } = useToast();

  const [volunteers, setVolunteers] = useState(initialVolunteers);
  const [search, setSearch] = useState("");
  const [addModalVolunteer, setAddModalVolunteer] = useState(null);
  const [selectedProgramId, setSelectedProgramId] = useState(
    programs[0]?.id ? String(programs[0].id) : ""
  );
  const [submitting, setSubmitting] = useState(false);

  const filtered = volunteers.filter((vol) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      vol.name.toLowerCase().includes(q) ||
      vol.email.toLowerCase().includes(q)
    );
  });

  async function handleAddProgram(event) {
    event.preventDefault();
    if (!addModalVolunteer || !selectedProgramId) return;

    setSubmitting(true);
    try {
      const res = await fetch(`/api/programs/${selectedProgramId}/members`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ volunteerId: addModalVolunteer.id }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Could not add volunteer to program", "error");
        return;
      }

      const programObj = programs.find(
        (p) => String(p.id) === String(selectedProgramId)
      );

      setVolunteers((prev) =>
        prev.map((vol) =>
          vol.id === addModalVolunteer.id
            ? {
                ...vol,
                programs: [
                  ...vol.programs,
                  { id: Number(selectedProgramId), name: programObj?.name || "Program" },
                ],
              }
            : vol
        )
      );

      showToast(
        `${addModalVolunteer.name} added to ${programObj?.name || "program"}.`,
        "success"
      );
      setAddModalVolunteer(null);
      router.refresh();
    } catch {
      showToast("Network error while adding volunteer", "error");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRemoveProgram(volunteer, program) {
    try {
      const res = await fetch(
        `/api/programs/${program.id}/members?volunteerId=${volunteer.id}`,
        { method: "DELETE" }
      );
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Could not remove volunteer from program", "error");
        return;
      }

      setVolunteers((prev) =>
        prev.map((vol) =>
          vol.id === volunteer.id
            ? {
                ...vol,
                programs: vol.programs.filter((p) => p.id !== program.id),
              }
            : vol
        )
      );
      showToast(
        `Removed ${volunteer.name} from ${program.name}.`,
        "success"
      );
      router.refresh();
    } catch {
      showToast("Network error while removing volunteer", "error");
    }
  }

  return (
    <div>
      <div className="dash-header">
        <div>
          <h1 className="dash-greeting">Manage Volunteers</h1>
          <p className="dash-subtitle">
            Search volunteers, review their signups, and manage program memberships.
          </p>
        </div>

        <div style={{ position: "relative", minWidth: 260 }}>
          <Search
            size={16}
            color="#778a99"
            style={{ position: "absolute", left: 12, top: 12 }}
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name or email..."
            style={{
              width: "100%",
              padding: "9px 12px 9px 36px",
              border: "1px solid var(--border)",
              borderRadius: "var(--radius-sm)",
              fontSize: "0.9rem",
              backgroundColor: "var(--bg-card)",
            }}
          />
        </div>
      </div>

      <Card>
        {filtered.length === 0 ? (
          <div className="empty-state-box">
            <Users size={24} color="#778a99" style={{ marginBottom: 8 }} />
            <div>
              {volunteers.length === 0
                ? "No volunteer accounts registered yet."
                : "No volunteers match your search."}
            </div>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Volunteer Name</th>
                  <th>Email</th>
                  <th>Programs</th>
                  <th>Total Signups</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((vol) => (
                  <tr key={vol.id}>
                    <td>
                      <strong>{vol.name}</strong>
                    </td>
                    <td className="meta-text">{vol.email}</td>
                    <td>
                      {vol.programs.length === 0 ? (
                        <span className="meta-text">No programs</span>
                      ) : (
                        <div className="signup-roster">
                          {vol.programs.map((prog) => (
                            <span key={prog.id} className="signup-chip">
                              <span>{prog.name}</span>
                              <button
                                type="button"
                                className="chip-remove"
                                title={`Remove from ${prog.name}`}
                                aria-label={`Remove ${vol.name} from ${prog.name}`}
                                onClick={() => handleRemoveProgram(vol, prog)}
                              >
                                <X size={13} />
                              </button>
                            </span>
                          ))}
                        </div>
                      )}
                    </td>
                    <td>
                      <Badge variant="Open">{vol.total_signups}</Badge>
                    </td>
                    <td>
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => {
                          setAddModalVolunteer(vol);
                          if (programs.length > 0) {
                            setSelectedProgramId(String(programs[0].id));
                          }
                        }}
                        disabled={programs.length === 0}
                      >
                        <UserPlus size={14} />
                        Add to Program
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Modal
        isOpen={Boolean(addModalVolunteer)}
        onClose={() => setAddModalVolunteer(null)}
        title={`Add ${addModalVolunteer?.name || "Volunteer"} to Program`}
      >
        <form onSubmit={handleAddProgram} className="form-stack">
          <label className="field">
            <span>Select Program</span>
            <select
              value={selectedProgramId}
              onChange={(e) => setSelectedProgramId(e.target.value)}
              required
            >
              {programs.map((prog) => (
                <option key={prog.id} value={prog.id}>
                  {prog.name}
                </option>
              ))}
            </select>
          </label>
          <div className="action-row" style={{ justifyContent: "flex-end" }}>
            <Button
              variant="secondary"
              onClick={() => setAddModalVolunteer(null)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={submitting}>
              Add to Program
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
