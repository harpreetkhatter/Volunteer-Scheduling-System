import { NextResponse } from "next/server";
import pool from "@/lib/db";
import { requireAuth, requireCoordinator } from "@/lib/auth";
import { recordHistoryEvent } from "@/lib/history";

export async function GET(request, { params }) {
  const { user, response } = await requireAuth();
  if (response) return response;

  const { id } = await params;
  const shiftId = Number(id);
  if (!Number.isInteger(shiftId) || shiftId <= 0) {
    return NextResponse.json({ error: "Invalid shift ID" }, { status: 400 });
  }

  try {
    const shiftResult = await pool.query(
      `SELECT s.id, s.program_id, p.is_archived
       FROM shifts s
       INNER JOIN programs p ON p.id = s.program_id
       WHERE s.id = $1`,
      [shiftId]
    );
    const shift = shiftResult.rows[0];
    if (!shift) {
      return NextResponse.json({ error: "Shift not found" }, { status: 404 });
    }

    if (user.role === "volunteer") {
      if (shift.is_archived) {
        return NextResponse.json({ error: "Shift not found" }, { status: 404 });
      }
      const memberCheck = await pool.query(
        `SELECT 1 FROM program_memberships
         WHERE program_id = $1 AND volunteer_id = $2`,
        [shift.program_id, user.id]
      );
      if (memberCheck.rowCount === 0) {
        return NextResponse.json(
          { error: "You do not belong to this program" },
          { status: 403 }
        );
      }
    }

    const result = await pool.query(
      `SELECT sh.id,
              sh.event_type,
              sh.old_state,
              sh.new_state,
              sh.note,
              sh.created_at,
              actor.name AS actor_name,
              target_user.name AS target_user_name
       FROM shift_history sh
       INNER JOIN users actor ON actor.id = sh.actor_id
       LEFT JOIN users target_user ON target_user.id = sh.target_user_id
       WHERE sh.shift_id = $1
       ORDER BY sh.created_at ASC, sh.id ASC`,
      [shiftId]
    );

    return NextResponse.json({ events: result.rows });
  } catch (error) {
    console.error("Failed to load shift history:", error.message);
    return NextResponse.json(
      { error: "Could not load shift history" },
      { status: 500 }
    );
  }
}

export async function POST(request, { params }) {
  const { user, response } = await requireCoordinator();
  if (response) return response;

  const { id } = await params;
  const shiftId = Number(id);
  if (!Number.isInteger(shiftId) || shiftId <= 0) {
    return NextResponse.json({ error: "Invalid shift ID" }, { status: 400 });
  }

  try {
    const body = await request.json();
    const note = typeof body.note === "string" ? body.note.trim() : "";
    if (!note) {
      return NextResponse.json({ error: "Note text is required" }, { status: 400 });
    }

    const shiftCheck = await pool.query(`SELECT id FROM shifts WHERE id = $1`, [
      shiftId,
    ]);
    if (shiftCheck.rowCount === 0) {
      return NextResponse.json({ error: "Shift not found" }, { status: 404 });
    }

    await recordHistoryEvent(pool, {
      shiftId,
      eventType: "note",
      actorId: user.id,
      note,
    });

    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (error) {
    console.error("Failed to add shift note:", error.message);
    return NextResponse.json({ error: "Could not add note" }, { status: 500 });
  }
}
