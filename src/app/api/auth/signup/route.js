import { NextResponse } from "next/server";
import pool from "@/lib/db";
import { hashPassword, setSessionCookie } from "@/lib/auth";

export async function POST(request) {
  try {
    const body = await request.json();
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";
    const role = body.role === "coordinator" ? "coordinator" : "volunteer";

    if (!name) {
      return NextResponse.json({ error: "Name is required" }, { status: 400 });
    }
    if (!email || !email.includes("@")) {
      return NextResponse.json({ error: "A valid email is required" }, { status: 400 });
    }
    if (password.length < 6) {
      return NextResponse.json(
        { error: "Password must be at least 6 characters" },
        { status: 400 }
      );
    }
    if (body.role && body.role !== "coordinator" && body.role !== "volunteer") {
      return NextResponse.json(
        { error: "Role must be coordinator or volunteer" },
        { status: 400 }
      );
    }

    const passwordHash = await hashPassword(password);

    const result = await pool.query(
      `INSERT INTO users (name, email, password_hash, role)
       VALUES ($1, $2, $3, $4)
       RETURNING id, name, email, role`,
      [name, email, passwordHash, role]
    );

    const user = result.rows[0];
    const response = NextResponse.json({ user }, { status: 201 });
    setSessionCookie(response, user);
    return response;
  } catch (error) {
    if (error.code === "23505") {
      return NextResponse.json(
        { error: "An account with this email already exists" },
        { status: 409 }
      );
    }
    console.error("Signup failed:", error.message);
    return NextResponse.json({ error: "Could not create account" }, { status: 500 });
  }
}
