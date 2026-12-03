"use client";

import { useState } from "react";
import Sidebar from "@/components/layout/Sidebar";
import Topbar from "@/components/layout/Topbar";

export default function AppShell({ user, alertCount = 0, children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  if (!user) {
    return <>{children}</>;
  }

  return (
    <div className="app-shell">
      <Sidebar
        user={user}
        alertCount={alertCount}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <div className="app-main">
        <Topbar
          user={user}
          alertCount={alertCount}
          onOpenSidebar={() => setSidebarOpen(true)}
        />
        <main className="app-content">{children}</main>
      </div>
    </div>
  );
}
