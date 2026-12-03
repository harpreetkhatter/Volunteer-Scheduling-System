import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import AlertsClient from "@/components/AlertsClient";

export default async function AlertsPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }
  if (user.role !== "coordinator") {
    redirect("/");
  }

  return <AlertsClient />;
}
