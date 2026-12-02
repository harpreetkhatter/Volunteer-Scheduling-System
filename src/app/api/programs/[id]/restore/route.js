import { NextResponse } from "next/server";
import pool from "@/lib/db";
import { requireCoordinator } from "@/lib/auth";

export async function POST(request, { params }) {
  const { response } = await requireCoordinator();
  if (response) return response;

  const { id } = await params;
  const programId = Number(id);
  if (!Number.isInteger(programId) || programId <= 0) {
    return NextResponse.json({ error: "Invalid program ID" }, { status: 400 });
  }

  try {
    const result = await pool.query(
      `UPDATE programs
       SET is_archived = FALSE
       WHERE id = $1
       RETURNING id, name, description, is_archived, created_by, created_at`,
      [programId]
    );

    if (result.rowCount === 0) {
      return NextResponse.json({ error: "Program not found" }, { status: 404 });
    }

    return NextResponse.json({ program: result.rows[0] });
  } catch (error) {
    console.error("Failed to restore program:", error.message);
    return NextResponse.json(
      { error: "Could not restore program" },
      { status: 500 }
    );
  }
}
