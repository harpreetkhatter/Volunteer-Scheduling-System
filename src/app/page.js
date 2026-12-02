import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";

export default async function HomePage() {
  const user = await getCurrentUser();

  return (
    <main className="container">
      <div className="card">
        <h1>Volunteer Scheduling System</h1>
        {user ? (
          <>
            <p className="subtitle">
              Signed in as <strong>{user.name}</strong> ({user.role}).
            </p>
            <div className="action-row">
              <Link href="/programs" className="btn-primary">
                View Programs
              </Link>
              <Link href="/shifts" className="btn-secondary">
                Find Shifts
              </Link>
            </div>
          </>
        ) : (
          <>
            <p className="subtitle">
              Sign in to view your volunteer programs, sign up for shifts, or manage schedules.
            </p>
            <div className="action-row">
              <Link href="/login" className="btn-primary">
                Sign in
              </Link>
              <Link href="/signup" className="btn-secondary">
                Create account
              </Link>
            </div>
          </>
        )}
      </div>
    </main>
  );
}
