import "./globals.css";

export const metadata = {
  title: "Volunteer Scheduling System",
  description: "Manage volunteer programs, shifts, signups, and alerts.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
