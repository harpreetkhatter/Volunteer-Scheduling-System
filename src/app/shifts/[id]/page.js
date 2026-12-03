import { redirect } from "next/navigation";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import ShiftDetailClient from "@/components/ShiftDetailClient";
import { getCurrentUser } from "@/lib/auth";
import pool from "@/lib/db";

export default async function ShiftDetailPage({ params }) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const { id } = await params;
  const shiftId = Number(id);
  if (!Number.isInteger(shiftId) || shiftId <= 0) {
    return (
      <Card title="Shift Not Found">
        <p className="subtitle">Invalid shift ID.</p>
        <Button variant="secondary" href="/shifts">
          Back to All Shifts
        </Button>
      </Card>
    );
  }

  const shiftRes = await pool.query(
    `SELECT s.id,
            s.program_id,
            p.name AS program_name,
            p.description AS program_description,
            p.is_archived,
            TO_CHAR(s.shift_date, 'YYYY-MM-DD') AS shift_date,
            TO_CHAR(s.start_time, 'HH24:MI') AS start_time,
            s.duration_minutes,
            s.location,
            s.required_headcount,
            s.is_closed
     FROM shifts s
     INNER JOIN programs p ON p.id = s.program_id
     WHERE s.id = $1`,
    [shiftId]
  );

  const shift = shiftRes.rows[0];
  if (!shift) {
    return (
      <Card title="Shift Not Found">
        <p className="subtitle">This shift does not exist or was deleted.</p>
        <Button variant="secondary" href="/shifts">
          Back to All Shifts
        </Button>
      </Card>
    );
  }

  if (user.role === "volunteer") {
    const memberCheck = await pool.query(
      `SELECT 1 FROM program_memberships
       WHERE program_id = $1 AND volunteer_id = $2`,
      [shift.program_id, user.id]
    );
    if (memberCheck.rowCount === 0 || shift.is_archived) {
      return (
        <Card title="Unauthorized Access">
          <p className="subtitle">
            You do not have permission to view this shift.
          </p>
          <Button variant="primary" href="/shifts">
            Back to All Shifts
          </Button>
        </Card>
      );
    }
  }

  const rosterRes = await pool.query(
    `SELECT su.volunteer_id,
            u.name AS volunteer_name,
            u.email AS volunteer_email
     FROM signups su
     INNER JOIN users u ON u.id = su.volunteer_id
     WHERE su.shift_id = $1
     ORDER BY su.created_at ASC`,
    [shiftId]
  );

  const count = rosterRes.rows.length;
  const fillState = shift.is_closed
    ? "Closed"
    : count === 0
    ? "Open"
    : count < shift.required_headcount
    ? "Partially Filled"
    : "Filled";

  let programMembers = [];
  if (user.role === "coordinator") {
    const membersRes = await pool.query(
      `SELECT u.id, u.name, u.email
       FROM program_memberships pm
       INNER JOIN users u ON u.id = pm.volunteer_id
       WHERE pm.program_id = $1
       ORDER BY u.name ASC`,
      [shift.program_id]
    );
    programMembers = membersRes.rows;
  }

  return (
    <ShiftDetailClient
      user={user}
      initialShift={{ ...shift, fill_state: fillState }}
      initialRoster={rosterRes.rows}
      programMembers={programMembers}
    />
  );
}
