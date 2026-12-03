import { NextResponse } from "next/server";
import { requireCoordinator } from "@/lib/auth";
import { getUnderstaffedAlerts } from "@/lib/alerts";

export async function GET() {
  const { response } = await requireCoordinator();
  if (response) return response;

  try {
    const alerts = await getUnderstaffedAlerts();
    return NextResponse.json({ alerts, count: alerts.length });
  } catch (error) {
    console.error("Failed to load alerts:", error.message);
    return NextResponse.json(
      { error: "Could not load understaffed alerts" },
      { status: 500 }
    );
  }
}
