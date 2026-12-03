import { redirect } from "next/navigation";
import ActivityHistoryClient from "@/components/ActivityHistoryClient";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import { getCurrentUser } from "@/lib/auth";
import pool from "@/lib/db";

export default async function ActivityHistoryPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  if (user.role !== "coordinator") {
    return (
      <Card title="Unauthorized Access">
        <p className="subtitle">
          Only coordinators can view the global activity history log. You can view individual shift timelines from Shift Details.
        </p>
        <Button variant="primary" href="/">
          Back to Dashboard
        </Button>
      </Card>
    );
  }

  const result = await pool.query(
    `SELECT sh.id,
            sh.shift_id,
            sh.event_type,
            sh.old_state,
            sh.new_state,
            sh.note,
            sh.created_at,
            s.program_id,
            p.name AS program_name,
            TO_CHAR(s.shift_date, 'YYYY-MM-DD') AS shift_date,
            TO_CHAR(s.start_time, 'HH24:MI') AS start_time,
            s.location,
            actor.name AS actor_name,
            target.name AS target_user_name
     FROM shift_history sh
     INNER JOIN shifts s ON s.id = sh.shift_id
     INNER JOIN programs p ON p.id = s.program_id
     INNER JOIN users actor ON actor.id = sh.actor_id
     LEFT JOIN users target ON target.id = sh.target_user_id
     ORDER BY sh.created_at DESC, sh.id DESC
     LIMIT 150`
  );

  return <ActivityHistoryClient events={result.rows} />;
}
