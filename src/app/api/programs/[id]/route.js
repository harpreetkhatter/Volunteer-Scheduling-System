import { NextResponse } from "next/server";
import pool from "@/lib/db";
import { requireAuth, requireCoordinator } from "@/lib/auth";

export async function GET(request, { params }) {
  const { user, response } = await requireAuth();
  if (response) return response;

  const { id } = await params;
  const programId = Number(id);
  if (!Number.isInteger(programId) || programId <= 0) {
    return NextResponse.json({ error: "Invalid program ID" }, { status: 400 });
  }

  try {
    const programResult = await pool.query(
      `SELECT id, name, description, is_archived, created_by, created_at
       FROM programs
       WHERE id = $1`,
      [programId]
    );

    const program = programResult.rows[0];
    if (!program) {
      return NextResponse.json({ error: "Program not found" }, { status: 404 });
    }

    if (user.role === "volunteer") {
      if (program.is_archived) {
        return NextResponse.json({ error: "Program not found" }, { status: 404 });
      }
      const memberCheck = await pool.query(
        `SELECT 1 FROM program_memberships
         WHERE program_id = $1 AND volunteer_id = $2`,
        [programId, user.id]
      );
      if (memberCheck.rowCount === 0) {
        return NextResponse.json(
          { error: "You do not belong to this program" },
          { status: 403 }
        );
      }
    }

    const membersResult = await pool.query(
      `SELECT u.id, u.name, u.email, pm.created_at AS joined_at
       FROM program_memberships pm
       INNER JOIN users u ON u.id = pm.volunteer_id
       WHERE pm.program_id = $1
       ORDER BY u.name ASC`,
      [programId]
    );

    return NextResponse.json({
      program,
      members: membersResult.rows,
    });
  } catch (error) {
    console.error("Failed to fetch program:", error.message);
    return NextResponse.json({ error: "Could not load program" }, { status: 500 });
  }
}

export async function PATCH(request, { params }) {
  const { response } = await requireCoordinator();
  if (response) return response;

  const { id } = await params;
  const programId = Number(id);
  if (!Number.isInteger(programId) || programId <= 0) {
    return NextResponse.json({ error: "Invalid program ID" }, { status: 400 });
  }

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
      `UPDATE programs
       SET name = $1, description = $2
       WHERE id = $3
       RETURNING id, name, description, is_archived, created_by, created_at`,
      [name, description, programId]
    );

    if (result.rowCount === 0) {
      return NextResponse.json({ error: "Program not found" }, { status: 404 });
    }

    return NextResponse.json({ program: result.rows[0] });
  } catch (error) {
    console.error("Failed to update program:", error.message);
    return NextResponse.json({ error: "Could not update program" }, { status: 500 });
  }
}
