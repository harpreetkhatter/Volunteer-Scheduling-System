"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function Navbar({ user, alertCount = 0 }) {
  const router = useRouter();
  const [loggingOut, setLoggingOut] = useState(false);

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/login");
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link href="/" className="brand">
          Volunteer Scheduling
        </Link>

        <nav className="nav-links">
          {user ? (
            <>
              <Link href="/">Dashboard</Link>
              <Link href="/programs">Programs</Link>
              <Link href="/shifts">Find Shifts</Link>
              {user.role === "coordinator" && (
                <Link href="/alerts" className="nav-alert-link">
                  Alerts
                  {alertCount > 0 && (
                    <span className="alert-badge">{alertCount}</span>
                  )}
                </Link>
              )}
              <span className="user-pill">
                {user.name} ({user.role})
              </span>
              <button
                type="button"
                className="btn-secondary"
                onClick={handleLogout}
                disabled={loggingOut}
              >
                {loggingOut ? "Signing out..." : "Sign out"}
              </button>
            </>
          ) : (
            <>
              <Link href="/login">Sign in</Link>
              <Link href="/signup" className="btn-primary-link">
                Sign up
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
