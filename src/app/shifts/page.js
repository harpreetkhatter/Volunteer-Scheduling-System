import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import ShiftsClient from "@/components/ShiftsClient";

export default async function ShiftsPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  return <ShiftsClient user={user} />;
}
