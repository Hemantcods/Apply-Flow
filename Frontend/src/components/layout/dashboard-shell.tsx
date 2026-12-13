"use client";

import { X } from "lucide-react";
import { useState } from "react";

import { Sidebar } from "@/components/layout/sidebar";
import { Topbar } from "@/components/layout/topbar";
import type { Candidate, DashboardStats, SystemStatus } from "@/types";

export function DashboardShell({
  children,
  candidate,
  stats,
  system,
}: {
  children: React.ReactNode;
  candidate: Candidate | null;
  stats: DashboardStats;
  system: SystemStatus;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen bg-background">
      <Sidebar
        candidate={candidate}
        stats={stats}
        className="fixed inset-y-0 left-0 z-40 hidden w-64 border-r border-black/20 lg:flex"
      />

      {mobileOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Close navigation"
            className="absolute inset-0 bg-[#0b1410]/55 backdrop-blur-[2px]"
            onClick={() => setMobileOpen(false)}
          />
          <div className="absolute inset-y-0 left-0 w-72 shadow-2xl">
            <Sidebar
              candidate={candidate}
              stats={stats}
              onNavigate={() => setMobileOpen(false)}
              className="h-full"
            />
            <button
              type="button"
              aria-label="Close navigation"
              onClick={() => setMobileOpen(false)}
              className="absolute right-3 top-4 rounded-[3px] p-1.5 text-white/60 hover:bg-white/10 hover:text-white"
            >
              <X className="size-4" />
            </button>
          </div>
        </div>
      ) : null}

      <div className="lg:pl-64">
        <Topbar
          onOpenMenu={() => setMobileOpen(true)}
          candidate={candidate}
          system={system}
        />
        <main className="mx-auto w-full max-w-[1440px] px-4 pb-16 pt-7 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
