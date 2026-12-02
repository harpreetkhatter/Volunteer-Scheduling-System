"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

function getBadgeClass(fillState) {
  if (fillState === "Open") return "badge badge-open";
  if (fillState === "Partially Filled") return "badge badge-partial";
  if (fillState === "Filled") return "badge badge-filled";
  return "badge badge-closed";
}

export default function ShiftsClient({ user }) {
  const isVolunteer = user.role === "volunteer";

  const [programs, setPrograms] = useState([]);
  const [shifts, setShifts] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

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
          setPrograms(data.programs);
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
      setShifts(data.shifts);
      setTotalCount(data.totalCount);
      setTotalPages(data.totalPages);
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
    setError("");
    try {
      const res = await fetch(`/api/shifts/${shiftId}/signups`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not sign up for shift");
        return;
      }
      await loadShifts();
    } catch {
      setError("Network error while signing up");
    }
  }

  async function handleCancel(shiftId) {
    setError("");
    try {
      const res = await fetch(`/api/shifts/${shiftId}/signups`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not cancel signup");
        return;
      }
      await loadShifts();
    } catch {
      setError("Network error while cancelling signup");
    }
  }

  return (
    <main className="container">
      <div className="page-header">
        <div>
          <h1>Find Shifts</h1>
          <p className="subtitle">
            Search and filter shifts across{" "}
            {isVolunteer ? "programs you belong to" : "all active programs"}.
          </p>
        </div>
      </div>

      {error && <div className="error-banner">{error}</div>}

      <section className="card section-gap">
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
            <span>Fill state</span>
            <select
              value={fillState}
              onChange={(e) => {
                setFillState(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All states</option>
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
              <option value="fill_state">Fill state</option>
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
            {totalCount} matching shift{totalCount === 1 ? "" : "s"}
          </span>
          <button type="button" className="btn-secondary" onClick={resetFilters}>
            Reset Filters
          </button>
        </div>
      </section>

      <section className="card">
        {loading ? (
          <p className="subtitle">Loading shifts...</p>
        ) : shifts.length === 0 ? (
          <p className="subtitle">No shifts match your current filters.</p>
        ) : (
          <div className="shift-list">
            {shifts.map((shift) => (
              <div key={shift.id} className="shift-row">
                <div className="shift-row-main">
                  <div>
                    <div className="title-row">
                      <Link href={`/programs/${shift.program_id}`}>
                        <strong>{shift.program_name}</strong>
                      </Link>
                      <span className={getBadgeClass(shift.fill_state)}>
                        {shift.fill_state}
                      </span>
                    </div>
                    <p className="meta-text">
                      {shift.shift_date} at {shift.start_time} ·{" "}
                      {shift.duration_minutes} min · {shift.location} ·{" "}
                      {shift.signup_count} / {shift.required_headcount} spots filled
                    </p>
                  </div>

                  <div className="action-row">
                    {isVolunteer && !shift.is_closed && shift.is_signed_up && (
                      <button
                        type="button"
                        className="btn-danger-outline"
                        onClick={() => handleCancel(shift.id)}
                      >
                        Cancel Signup
                      </button>
                    )}
                    {isVolunteer &&
                      !shift.is_closed &&
                      !shift.is_signed_up &&
                      shift.fill_state !== "Filled" && (
                        <button
                          type="button"
                          className="btn-primary"
                          onClick={() => handleSignup(shift.id)}
                        >
                          Sign Up
                        </button>
                      )}
                    <Link
                      href={`/programs/${shift.program_id}`}
                      className="btn-secondary"
                    >
                      View Program
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="pagination-bar">
          <button
            type="button"
            className="btn-secondary"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
          >
            Previous
          </button>
          <span className="meta-text">
            Page {page} of {totalPages}
          </span>
          <button
            type="button"
            className="btn-secondary"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => p + 1)}
          >
            Next
          </button>
        </div>
      </section>
    </main>
  );
}
