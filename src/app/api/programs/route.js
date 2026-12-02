import { NextResponse } from "next/server";
import pool from "@/lib/db";
import { requireAuth, requireCoordinator } from "@/lib/auth";

export async function GET(request) {
  const { user, response } = await requireAuth();
  if (response) return response;

  try {
    const { searchParams } = new URL(request.url);
    const includeArchived = searchParams.get("includeArchived") === "true";

    if (user.role === "coordinator") {
      const result = await pool.query(
        `SELECT p.id, p.name, p.description, p.is_archived, p.created_by, p.created_at,
                COUNT(pm.id)::int AS member_count
         FROM programs p
         LEFT JOIN program_memberships pm ON pm.program_id = p.id
         WHERE ($1::boolean = TRUE OR p.is_archived = FALSE)
         GROUP BY p.id
         ORDER BY p.is_archived ASC, p.created_at DESC`,
        [includeArchived]
      );
      return NextResponse.json({ programs: result.rows });
    }

    // Volunteers only see active programs they belong to
    const result = await pool.query(
      `SELECT p.id, p.name, p.description, p.is_archived, p.created_by, p.created_at,
              COUNT(pm_all.id)::int AS member_count
       FROM programs p
       INNER JOIN program_memberships pm_self
         ON pm_self.program_id = p.id AND pm_self.volunteer_id = $1
       LEFT JOIN program_memberships pm_all ON pm_all.program_id = p.id
       WHERE p.is_archived = FALSE
       GROUP BY p.id
       ORDER BY p.created_at DESC`,
      [user.id]
    );
    return NextResponse.json({ programs: result.rows });
  } catch (error) {
    console.error("Failed to list programs:", error.message);
    return NextResponse.json({ error: "Could not load programs" }, { status: 500 });
  }
}

export async function POST(request) {
  const { user, response } = await requireCoordinator();
  if (response) return response;

  try {
    const body = await request.json();
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const description =
      typeof body.description === "string" ? body.description.trim() : "";

    if (!name) {
      return NextResponse.json(
        { error: "Program name is required" },
        { status: 400 }
      );
    }

    const result = await pool.query(
      `INSERT INTO programs (name, description, created_by)
       VALUES ($1, $2, $3)
       RETURNING id, name, description, is_archived, created_by, created_at`,
      [name, description, user.id]
    );

    return NextResponse.json({ program: result.rows[0] }, { status: 201 });
  } catch (error) {
    console.error("Failed to create program:", error.message);
    return NextResponse.json({ error: "Could not create program" }, { status: 500 });
  }
}
