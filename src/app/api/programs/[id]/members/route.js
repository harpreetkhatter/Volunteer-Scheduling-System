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
    const body = await request.json();
    const volunteerId = Number(body.volunteerId);
    if (!Number.isInteger(volunteerId) || volunteerId <= 0) {
      return NextResponse.json(
        { error: "Valid volunteerId is required" },
        { status: 400 }
      );
    }

    const programCheck = await pool.query(
      `SELECT id FROM programs WHERE id = $1`,
      [programId]
    );
    if (programCheck.rowCount === 0) {
      return NextResponse.json({ error: "Program not found" }, { status: 404 });
    }

    const userCheck = await pool.query(
      `SELECT id, name, email, role FROM users WHERE id = $1`,
      [volunteerId]
    );
    const volunteer = userCheck.rows[0];
    if (!volunteer) {
      return NextResponse.json({ error: "Volunteer not found" }, { status: 404 });
    }
    if (volunteer.role !== "volunteer") {
      return NextResponse.json(
        { error: "Only volunteer accounts can be added as program members" },
        { status: 400 }
      );
    }

    await pool.query(
      `INSERT INTO program_memberships (program_id, volunteer_id)
       VALUES ($1, $2)`,
      [programId, volunteerId]
    );

    return NextResponse.json(
      {
        member: {
          id: volunteer.id,
          name: volunteer.name,
          email: volunteer.email,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    if (error.code === "23505") {
      return NextResponse.json(
        { error: "Volunteer is already a member of this program" },
        { status: 409 }
      );
    }
    console.error("Failed to add member:", error.message);
    return NextResponse.json(
      { error: "Could not add volunteer to program" },
      { status: 500 }
    );
  }
}

export async function DELETE(request, { params }) {
  const { response } = await requireCoordinator();
  if (response) return response;

  const { id } = await params;
  const programId = Number(id);
  if (!Number.isInteger(programId) || programId <= 0) {
    return NextResponse.json({ error: "Invalid program ID" }, { status: 400 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const volunteerId = Number(searchParams.get("volunteerId"));
    if (!Number.isInteger(volunteerId) || volunteerId <= 0) {
      return NextResponse.json(
        { error: "Valid volunteerId query parameter is required" },
        { status: 400 }
      );
    }

    const result = await pool.query(
      `DELETE FROM program_memberships
       WHERE program_id = $1 AND volunteer_id = $2`,
      [programId, volunteerId]
    );

    if (result.rowCount === 0) {
      return NextResponse.json(
        { error: "Volunteer is not a member of this program" },
        { status: 404 }
      );
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Failed to remove member:", error.message);
    return NextResponse.json(
      { error: "Could not remove volunteer from program" },
      { status: 500 }
    );
  }
}
