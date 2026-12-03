import { NextResponse } from "next/server";
import pool from "@/lib/db";
import { requireCoordinator } from "@/lib/auth";

export async function POST(request, { params }) {
  const { user, response } = await requireCoordinator();
  if (response) return response;

  const { shiftId } = await params;
  const id = Number(shiftId);
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json({ error: "Invalid shift ID" }, { status: 400 });
  }

  try {
    const shiftCheck = await pool.query(`SELECT id FROM shifts WHERE id = $1`, [
      id,
    ]);
    if (shiftCheck.rowCount === 0) {
      return NextResponse.json({ error: "Shift not found" }, { status: 404 });
    }

    await pool.query(
      `INSERT INTO alert_dismissals (shift_id, dismissed_by)
       VALUES ($1, $2)
       ON CONFLICT (shift_id)
       DO UPDATE SET dismissed_by = EXCLUDED.dismissed_by, dismissed_at = NOW()`,
      [id, user.id]
    );

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Failed to dismiss alert:", error.message);
    return NextResponse.json(
      { error: "Could not dismiss alert" },
      { status: 500 }
    );
  }
}
