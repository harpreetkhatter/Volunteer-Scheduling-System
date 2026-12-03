"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { HeartHandshake, LogIn } from "lucide-react";
import Button from "@/components/ui/Button";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (!email.trim() || !password) {
      setError("Please enter your email and password.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Sign in failed");
        return;
      }

      router.push("/");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 20,
      }}
    >
      <div className="vh-card" style={{ width: "100%", maxWidth: 420, padding: "28px 26px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 18 }}>
          <span className="sidebar-logo">
            <HeartHandshake size={18} />
          </span>
          <span style={{ fontWeight: 700, fontSize: "1.1rem", color: "var(--text-primary)" }}>
            VolunteerHub
          </span>
        </div>

        <h1 style={{ fontSize: "1.35rem", marginBottom: 4 }}>Welcome back</h1>
        <p className="subtitle" style={{ marginBottom: 20 }}>
          Sign in with your email and password to continue.
        </p>

        {error && <div className="error-banner">{error}</div>}

        <form onSubmit={handleSubmit} className="form-stack">
          <label className="field">
            <span>Email</span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
            />
          </label>

          <label className="field">
            <span>Password</span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              required
            />
          </label>

          <Button type="submit" variant="primary" loading={loading} style={{ width: "100%", marginTop: 4 }}>
            <LogIn size={16} />
            Login
          </Button>
        </form>

        <p className="auth-footer" style={{ textAlign: "center" }}>
          Need an account? <Link href="/signup">Register here</Link>
        </p>
      </div>
    </main>
  );
}
