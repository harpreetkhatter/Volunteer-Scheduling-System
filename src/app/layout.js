import "./globals.css";
import AppShell from "@/components/layout/AppShell";
import { ToastProvider } from "@/components/ui/Toast";
import { getCurrentUser } from "@/lib/auth";
import { getUnderstaffedAlertCount } from "@/lib/alerts";

export const metadata = {
  title: "VolunteerHub — Volunteer Scheduling",
  description: "Manage volunteer programs, shifts, signups, and alerts.",
};

export default async function RootLayout({ children }) {
  const user = await getCurrentUser();
  const alertCount = user ? await getUnderstaffedAlertCount(user) : 0;

  return (
    <html lang="en">
      <body>
        <ToastProvider>
          <AppShell user={user} alertCount={alertCount}>
            {children}
          </AppShell>
        </ToastProvider>
      </body>
    </html>
  );
}
