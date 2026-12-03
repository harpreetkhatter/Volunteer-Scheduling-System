import { redirect } from "next/navigation";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import VolunteersClient from "@/components/VolunteersClient";
import { getCurrentUser } from "@/lib/auth";
import pool from "@/lib/db";

export default async function VolunteersPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  if (user.role !== "coordinator") {
    return (
      <Card title="Unauthorized Access">
        <p className="subtitle">
          Only coordinators can view and manage volunteer memberships.
        </p>
        <Button variant="primary" href="/">
          Back to Dashboard
        </Button>
      </Card>
    );
  }

  const [volunteersRes, membershipsRes, programsRes] = await Promise.all([
    pool.query(
      `SELECT u.id, u.name, u.email, COUNT(su.id)::int AS total_signups
       FROM users u
       LEFT JOIN signups su ON su.volunteer_id = u.id
       WHERE u.role = 'volunteer'
       GROUP BY u.id
       ORDER BY u.name ASC`
    ),
    pool.query(
      `SELECT pm.volunteer_id, p.id AS program_id, p.name AS program_name
       FROM program_memberships pm
       INNER JOIN programs p ON p.id = pm.program_id
       WHERE p.is_archived = FALSE
       ORDER BY p.name ASC`
    ),
    pool.query(
      `SELECT id, name
       FROM programs
       WHERE is_archived = FALSE
       ORDER BY name ASC`
    ),
  ]);

  const programsByVolunteer = {};
  for (const row of membershipsRes.rows) {
    if (!programsByVolunteer[row.volunteer_id]) {
      programsByVolunteer[row.volunteer_id] = [];
    }
    programsByVolunteer[row.volunteer_id].push({
      id: row.program_id,
      name: row.program_name,
    });
  }

  const volunteers = volunteersRes.rows.map((vol) => ({
    ...vol,
    programs: programsByVolunteer[vol.id] || [],
  }));

  return (
    <VolunteersClient
      initialVolunteers={volunteers}
      programs={programsRes.rows}
    />
  );
}
