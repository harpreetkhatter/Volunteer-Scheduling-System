import { NextResponse } from "next/server";
import pool from "@/lib/db";
import { requireCoordinator } from "@/lib/auth";

export async function GET(request) {
  const { response } = await requireCoordinator();
  if (response) return response;

  try {
    const { searchParams } = new URL(request.url);
    const role = searchParams.get("role");

    const result = role
      ? await pool.query(
          `SELECT id, name, email, role, created_at
           FROM users
           WHERE role = $1
           ORDER BY name ASC`,
          [role]
        )
      : await pool.query(
          `SELECT id, name, email, role, created_at
           FROM users
           ORDER BY name ASC`
        );

    return NextResponse.json({ users: result.rows });
  } catch (error) {
    console.error("Failed to list users:", error.message);
    return NextResponse.json({ error: "Could not load users" }, { status: 500 });
  }
}
