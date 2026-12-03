import { NextResponse } from "next/server";
import pool from "@/lib/db";
import { requireCoordinator } from "@/lib/auth";
import { buildRosterCsv } from "@/lib/recurring-utils";

export async function GET(request, { params }) {
  const { response } = await requireCoordinator();
  if (response) return response;

  const { id } = await params;
  const programId = Number(id);
  if (!Number.isInteger(programId) || programId <= 0) {
    return NextResponse.json({ error: "Invalid program ID" }, { status: 400 });
  }

  try {
    const programCheck = await pool.query(
      `SELECT id FROM programs WHERE id = $1`,
      [programId]
    );
    if (programCheck.rowCount === 0) {
      return NextResponse.json({ error: "Program not found" }, { status: 404 });
    }

    const result = await pool.query(
      `SELECT u.name,
              u.email,
              COUNT(s.id)::int AS signup_count,
              COALESCE(SUM(s.duration_minutes), 0)::int AS total_minutes
       FROM program_memberships pm
       INNER JOIN users u ON u.id = pm.volunteer_id
       LEFT JOIN signups su ON su.volunteer_id = u.id
       LEFT JOIN shifts s ON s.id = su.shift_id AND s.program_id = pm.program_id
       WHERE pm.program_id = $1
       GROUP BY u.id, u.name, u.email
       ORDER BY u.name ASC`,
      [programId]
    );

    const csv = buildRosterCsv(result.rows);
    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="program-${programId}-roster.csv"`,
      },
    });
  } catch (error) {
    console.error("Failed to export roster CSV:", error.message);
    return NextResponse.json(
      { error: "Could not export roster" },
      { status: 500 }
    );
  }
}
