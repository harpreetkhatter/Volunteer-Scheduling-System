import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { getUnderstaffedAlerts } from "@/lib/alerts";

export async function GET() {
  const { user, response } = await requireAuth();
  if (response) return response;

  try {
    const alerts = await getUnderstaffedAlerts(user);
    return NextResponse.json({ alerts, count: alerts.length });
  } catch (error) {
    console.error("Failed to load alerts:", error.message);
    return NextResponse.json(
      { error: "Could not load understaffed alerts" },
      { status: 500 }
    );
  }
}
