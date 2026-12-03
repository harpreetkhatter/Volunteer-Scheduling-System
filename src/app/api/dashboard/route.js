import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { getDashboardData } from "@/lib/dashboard";

export async function GET() {
  const { user, response } = await requireAuth();
  if (response) return response;

  try {
    const data = await getDashboardData(user);
    return NextResponse.json(data);
  } catch (error) {
    console.error("Failed to load dashboard:", error.message);
    return NextResponse.json(
      { error: "Could not load dashboard metrics" },
      { status: 500 }
    );
  }
}
