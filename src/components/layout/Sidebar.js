"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bell,
  CalendarDays,
  CalendarRange,
  ClipboardCheck,
  FolderKanban,
  HeartHandshake,
  History,
  LayoutDashboard,
  Users,
  X,
} from "lucide-react";

const MAIN_LINKS = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/programs", label: "Programs", icon: FolderKanban },
  { href: "/shifts", label: "All Shifts", icon: CalendarDays },
  { href: "/my-signups", label: "My Signups", icon: ClipboardCheck, volunteerOnly: true },
  { href: "/alerts", label: "Alerts", icon: Bell },
];

const COORDINATOR_LINKS = [
  { href: "/history", label: "Activity History", icon: History },
  { href: "/volunteers", label: "Manage Volunteers", icon: Users },
  { href: "/recurring", label: "Recurring Schedule", icon: CalendarRange },
];

function getInitials(name = "") {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("") || "VH";
}

function isLinkActive(pathname, href) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export default function Sidebar({ user, alertCount = 0, isOpen, onClose }) {
  const pathname = usePathname();

  return (
    <>
      {isOpen && (
        <div
          className="sidebar-backdrop"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside className={`sidebar ${isOpen ? "open" : ""}`}>
        <div className="sidebar-header">
          <Link href="/" className="sidebar-brand" onClick={onClose}>
            <span className="sidebar-logo">
              <HeartHandshake size={18} />
            </span>
            <span>VolunteerHub</span>
          </Link>

          <button
            type="button"
            className="sidebar-close-btn"
            onClick={onClose}
            aria-label="Close navigation"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="sidebar-nav" aria-label="Main navigation">
          {MAIN_LINKS.filter(
            (item) => !item.volunteerOnly || user.role === "volunteer"
          ).map((item) => {
            const Icon = item.icon;
            const active = isLinkActive(pathname, item.href);
            const showAlertBadge =
              item.href === "/alerts" && alertCount > 0;

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onClose}
                className={`sidebar-link ${active ? "active" : ""}`}
              >
                <span className="sidebar-link-left">
                  <Icon size={18} />
                  <span>{item.label}</span>
                </span>
                {showAlertBadge && (
                  <span className="sidebar-alert-pill">{alertCount}</span>
                )}
              </Link>
            );
          })}

          {user.role === "coordinator" && (
            <>
              <div className="sidebar-section-label">Coordinator</div>
              {COORDINATOR_LINKS.map((item) => {
                const Icon = item.icon;
                const active = isLinkActive(pathname, item.href);

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={onClose}
                    className={`sidebar-link ${active ? "active" : ""}`}
                  >
                    <span className="sidebar-link-left">
                      <Icon size={18} />
                      <span>{item.label}</span>
                    </span>
                  </Link>
                );
              })}
            </>
          )}
        </nav>

        <div className="sidebar-footer">
          <span className="user-avatar">{getInitials(user.name)}</span>
          <div className="sidebar-user-meta">
            <div className="sidebar-user-name">{user.name}</div>
            <div className="sidebar-user-role">{user.role}</div>
          </div>
        </div>
      </aside>
    </>
  );
}
