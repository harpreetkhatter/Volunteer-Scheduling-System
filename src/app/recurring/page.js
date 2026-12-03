import { redirect } from "next/navigation";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import RecurringPageClient from "@/components/RecurringPageClient";
import { getCurrentUser } from "@/lib/auth";
import pool from "@/lib/db";

export default async function RecurringPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  if (user.role !== "coordinator") {
    return (
      <Card title="Unauthorized Access">
        <p className="subtitle">
          Only coordinators can generate recurring schedules.
        </p>
        <Button variant="primary" href="/">
          Back to Dashboard
        </Button>
      </Card>
    );
  }

  const programsRes = await pool.query(
    `SELECT id, name
     FROM programs
     WHERE is_archived = FALSE
     ORDER BY name ASC`
  );

  return <RecurringPageClient programs={programsRes.rows} />;
}
