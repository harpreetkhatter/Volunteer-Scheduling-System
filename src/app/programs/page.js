import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import ProgramsClient from "@/components/ProgramsClient";

export default async function ProgramsPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  return <ProgramsClient user={user} />;
}
