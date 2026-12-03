"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CalendarDays, Clock, MapPin, RotateCcw } from "lucide-react";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import Pagination from "@/components/ui/Pagination";
import { useToast } from "@/components/ui/Toast";

export default function ShiftsClient({ user }) {
  const isVolunteer = user.role === "volunteer";
  const { showToast } = useToast();

  const [programs, setPrograms] = useState([]);
  const [shifts, setShifts] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyShiftId, setBusyShiftId] = useState(null);

  const [search, setSearch] = useState("");
  const [programId, setProgramId] = useState("");
  const [fillState, setFillState] = useState("");
  const [date, setDate] = useState("");
  const [sort, setSort] = useState("date");
  const [order, setOrder] = useState("asc");
  const [page, setPage] = useState(1);
  const limit = 10;

  useEffect(() => {
    async function loadPrograms() {
      try {
        const res = await fetch("/api/programs");
        if (res.ok) {
          const data = await res.json();
          setPrograms(data.programs || []);
        }
      } catch {
        // Ignore dropdown load error
      }
    }
    loadPrograms();
  }, []);

  async function loadShifts() {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set("search", search.trim());
      if (programId) params.set("programId", programId);
      if (fillState) params.set("fillState", fillState);
      if (date) params.set("date", date);
      params.set("sort", sort);
      params.set("order", order);
      params.set("page", String(page));
      params.set("limit", String(limit));

      const res = await fetch(`/api/shifts?${params.toString()}`);
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not load shifts");
        return;
      }
      setShifts(data.shifts || []);
      setTotalCount(data.totalCount || 0);
      setTotalPages(data.totalPages || 1);
    } catch {
      setError("Network error while loading shifts");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadShifts();
  }, [search, programId, fillState, date, sort, order, page]);

  function resetFilters() {
    setSearch("");
    setProgramId("");
    setFillState("");
    setDate("");
    setSort("date");
    setOrder("asc");
    setPage(1);
  }

  async function handleSignup(shiftId) {
    setBusyShiftId(shiftId);
    try {
      const res = await fetch(`/api/shifts/${shiftId}/signups`, {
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
      await loadShifts();
    } catch {
      showToast("Network error while signing up", "error");
    } finally {
      setBusyShiftId(null);
    }
  }

  async function handleCancel(shiftId) {
    setBusyShiftId(shiftId);
    try {
      const res = await fetch(`/api/shifts/${shiftId}/signups`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Could not cancel signup", "error");
        return;
      }
      showToast("Signup cancelled.", "success");
      await loadShifts();
    } catch {
      showToast("Network error while cancelling signup", "error");
    } finally {
      setBusyShiftId(null);
    }
  }

  return (
    <div>
      <div className="dash-header">
        <div>
          <h1 className="dash-greeting">All Shifts</h1>
          <p className="dash-subtitle">
            Search and filter shifts across{" "}
            {isVolunteer ? "programs you belong to" : "all active programs"}.
          </p>
        </div>
      </div>

      {error && <div className="error-banner">{error}</div>}

      <div className="section-gap">
        <Card>
          <div className="filter-bar">
            <label className="field">
              <span>Search program or location</span>
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="e.g. Pantry or Main Hall"
              />
            </label>

            <label className="field">
              <span>Program</span>
              <select
                value={programId}
                onChange={(e) => {
                  setProgramId(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">All programs</option>
                {programs.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="field">
              <span>Fill status</span>
              <select
                value={fillState}
                onChange={(e) => {
                  setFillState(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">All statuses</option>
                <option value="Open">Open</option>
                <option value="Partially Filled">Partially Filled</option>
                <option value="Filled">Filled</option>
                <option value="Closed">Closed</option>
              </select>
            </label>

            <label className="field">
              <span>Date</span>
              <input
                type="date"
                value={date}
                onChange={(e) => {
                  setDate(e.target.value);
                  setPage(1);
                }}
              />
            </label>

            <label className="field">
              <span>Sort by</span>
              <select
                value={sort}
                onChange={(e) => {
                  setSort(e.target.value);
                  setPage(1);
                }}
              >
                <option value="date">Date</option>
                <option value="start_time">Start time</option>
                <option value="fill_state">Fill status</option>
              </select>
            </label>

            <label className="field">
              <span>Order</span>
              <select
                value={order}
                onChange={(e) => {
                  setOrder(e.target.value);
                  setPage(1);
                }}
              >
                <option value="asc">Ascending</option>
                <option value="desc">Descending</option>
              </select>
            </label>
          </div>

          <div className="filter-footer">
            <span className="meta-text">
              {totalCount} matching {totalCount === 1 ? "shift" : "shifts"}
            </span>
            <Button variant="secondary" size="sm" onClick={resetFilters}>
              <RotateCcw size={14} />
              Reset Filters
            </Button>
          </div>
        </Card>
      </div>

      <Card>
        {loading ? (
          <div className="empty-state-box">Loading shifts...</div>
        ) : shifts.length === 0 ? (
          <div className="empty-state-box">
            No shifts match your current filters.
          </div>
        ) : (
          <>
            <div className="table-wrap shifts-desktop-table">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Program</th>
                    <th>Date &amp; Time</th>
                    <th>Duration</th>
                    <th>Location</th>
                    <th>Staffing</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {shifts.map((shift) => {
                    const pct = Math.min(
                      100,
                      Math.round(
                        (shift.signup_count / shift.required_headcount) * 100
                      )
                    );
                    return (
                      <tr key={shift.id}>
                        <td>
                          <Link href={`/programs/${shift.program_id}`}>
                            <strong>{shift.program_name}</strong>
                          </Link>
                        </td>
                        <td>
                          <div>{shift.shift_date}</div>
                          <div className="meta-text">{shift.start_time}</div>
                        </td>
                        <td>{shift.duration_minutes} min</td>
                        <td>{shift.location}</td>
                        <td style={{ minWidth: 110 }}>
                          <div style={{ fontWeight: 600, fontSize: "0.85rem" }}>
                            {shift.signup_count}/{shift.required_headcount}
                          </div>
                          <div className="vh-progress-track" style={{ marginTop: 4 }}>
                            <div
                              className="vh-progress-fill"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </td>
                        <td>
                          <Badge status={shift.fill_state} />
                        </td>
                        <td>
                          <div className="action-row">
                            {isVolunteer &&
                              !shift.is_closed &&
                              shift.is_signed_up && (
                                <Button
                                  variant="danger"
                                  size="sm"
                                  loading={busyShiftId === shift.id}
                                  onClick={() => handleCancel(shift.id)}
                                >
                                  Cancel
                                </Button>
                              )}
                            {isVolunteer &&
                              !shift.is_closed &&
                              !shift.is_signed_up &&
                              shift.fill_state !== "Filled" && (
                                <Button
                                  variant="primary"
                                  size="sm"
                                  loading={busyShiftId === shift.id}
                                  onClick={() => handleSignup(shift.id)}
                                >
                                  Sign Up
                                </Button>
                              )}
                            <Button
                              variant="secondary"
                              size="sm"
                              href={`/shifts/${shift.id}`}
                            >
                              Details
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="shifts-mobile-cards">
              {shifts.map((shift) => (
                <div key={shift.id} className="program-overview-item">
                  <div className="program-overview-top">
                    <Link
                      href={`/shifts/${shift.id}`}
                      className="program-overview-name"
                    >
                      {shift.program_name}
                    </Link>
                    <Badge status={shift.fill_state} />
                  </div>
                  <div
                    className="meta-text"
                    style={{ display: "flex", flexDirection: "column", gap: 4, marginBottom: 10 }}
                  >
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                      <CalendarDays size={14} /> {shift.shift_date} at {shift.start_time}
                    </span>
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                      <Clock size={14} /> {shift.duration_minutes} min &middot;{" "}
                      {shift.signup_count}/{shift.required_headcount} filled
                    </span>
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                      <MapPin size={14} /> {shift.location}
                    </span>
                  </div>
                  <div className="action-row">
                    {isVolunteer && !shift.is_closed && shift.is_signed_up && (
                      <Button
                        variant="danger"
                        size="sm"
                        loading={busyShiftId === shift.id}
                        onClick={() => handleCancel(shift.id)}
                      >
                        Cancel
                      </Button>
                    )}
                    {isVolunteer &&
                      !shift.is_closed &&
                      !shift.is_signed_up &&
                      shift.fill_state !== "Filled" && (
                        <Button
                          variant="primary"
                          size="sm"
                          loading={busyShiftId === shift.id}
                          onClick={() => handleSignup(shift.id)}
                        >
                          Sign Up
                        </Button>
                      )}
                    <Button
                      variant="secondary"
                      size="sm"
                      href={`/shifts/${shift.id}`}
                    >
                      View Details
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        <Pagination
          page={page}
          totalPages={totalPages}
          totalCount={totalCount}
          onPageChange={(nextPage) => setPage(nextPage)}
        />
      </Card>
    </div>
  );
}
