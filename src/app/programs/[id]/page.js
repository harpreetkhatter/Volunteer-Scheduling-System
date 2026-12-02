import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import ProgramDetailClient from "@/components/ProgramDetailClient";

export default async function ProgramDetailPage({ params }) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const { id } = await params;
  return <ProgramDetailClient programId={id} user={user} />;
}
