"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Bell, ChevronDown, LogOut, Menu, User } from "lucide-react";

function getPageTitle(pathname) {
  if (pathname === "/") return "Dashboard";
  if (pathname.startsWith("/programs/")) return "Program Details";
  if (pathname.startsWith("/programs")) return "Programs";
  if (pathname.startsWith("/shifts/")) return "Shift Details";
  if (pathname.startsWith("/shifts")) return "All Shifts";
  if (pathname.startsWith("/my-signups")) return "My Signups";
  if (pathname.startsWith("/alerts")) return "Alerts";
  if (pathname.startsWith("/history")) return "Activity History";
  if (pathname.startsWith("/volunteers")) return "Manage Volunteers";
  if (pathname.startsWith("/recurring")) return "Recurring Schedule";
  return "VolunteerHub";
}

function getInitials(name = "") {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("") || "VH";
}

export default function Topbar({ user, alertCount = 0, onOpenSidebar }) {
  const pathname = usePathname();
  const router = useRouter();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    function handleOutsideClick(event) {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      setDropdownOpen(false);
      router.push("/login");
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <header className="topbar">
      <div className="topbar-left">
        <button
          type="button"
          className="menu-toggle-btn"
          onClick={onOpenSidebar}
          aria-label="Open navigation"
        >
          <Menu size={20} />
        </button>
        <span className="topbar-title">{getPageTitle(pathname)}</span>
      </div>

      <div className="topbar-right">
        <Link href="/alerts" className="icon-btn" aria-label="Alerts">
          <Bell size={18} />
          {alertCount > 0 && (
            <span className="icon-btn-dot">{alertCount}</span>
          )}
        </Link>

        <div className="profile-menu-wrap" ref={menuRef}>
          <button
            type="button"
            className="profile-trigger"
            onClick={() => setDropdownOpen((prev) => !prev)}
            aria-expanded={dropdownOpen}
          >
            <span className="user-avatar" style={{ width: 30, height: 30, fontSize: "0.76rem" }}>
              {getInitials(user.name)}
            </span>
            <span className="profile-trigger-text">
              <span className="profile-trigger-name">{user.name}</span>
              <span className="profile-trigger-role">{user.role}</span>
            </span>
            <ChevronDown size={15} color="#778a99" />
          </button>

          {dropdownOpen && (
            <div className="profile-dropdown">
              <div className="profile-dropdown-header">
                <div style={{ fontWeight: 600, fontSize: "0.88rem" }}>{user.name}</div>
                <div className="profile-dropdown-email">{user.email}</div>
              </div>
              <Link
                href="/"
                className="dropdown-item"
                onClick={() => setDropdownOpen(false)}
              >
                <User size={15} />
                <span>Dashboard</span>
              </Link>
              <button
                type="button"
                className="dropdown-item danger"
                onClick={handleLogout}
                disabled={loggingOut}
              >
                <LogOut size={15} />
                <span>{loggingOut ? "Signing out..." : "Sign out"}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
