import { redirect } from "next/navigation";
import ActivityHistoryClient from "@/components/ActivityHistoryClient";
import { getCurrentUser } from "@/lib/auth";
import pool from "@/lib/db";

export default async function ActivityHistoryPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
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
     WHERE ($2::text = 'coordinator' OR EXISTS (
       SELECT 1 FROM program_memberships pm
       WHERE pm.program_id = p.id AND pm.volunteer_id = $1
     ))
     ORDER BY sh.created_at DESC, sh.id DESC
     LIMIT 150`,
    [user.id, user.role]
  );

  return <ActivityHistoryClient events={result.rows} />;
}
