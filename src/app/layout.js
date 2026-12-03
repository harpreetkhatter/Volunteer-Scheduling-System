import "./globals.css";
import Navbar from "@/components/Navbar";
import { getCurrentUser } from "@/lib/auth";
import { getUnderstaffedAlertCount } from "@/lib/alerts";

export const metadata = {
  title: "Volunteer Scheduling System",
  description: "Manage volunteer programs, shifts, signups, and alerts.",
};

export default async function RootLayout({ children }) {
  const user = await getCurrentUser();
  const alertCount =
    user?.role === "coordinator" ? await getUnderstaffedAlertCount() : 0;

  return (
    <html lang="en">
      <body>
        <Navbar user={user} alertCount={alertCount} />
        {children}
      </body>
    </html>
  );
}
