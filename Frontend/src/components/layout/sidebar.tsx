"use client";

import { ArrowUpRight, LogOut, Plus } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { toast } from "sonner";

import { Logo } from "@/components/brand/logo";
import { logout } from "@/lib/api/client";
import { navItems } from "@/lib/constants";
import { formatNumber, initials } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Candidate, DashboardStats } from "@/types";

export function Sidebar({
  className,
  onNavigate,
  candidate,
  stats,
}: {
  className?: string;
  onNavigate?: () => void;
  candidate: Candidate | null;
  stats: DashboardStats;
}) {
  const pathname = usePathname();
  const router = useRouter();

  async function signOut() {
    try {
      await logout();
    } catch {
      // Even if the backend is unreachable, clear the client view.
    }
    toast.success("Signed out");
    router.push("/login");
  }

  return (
    <aside
      className={cn(
        "flex h-full flex-col bg-sidebar text-sidebar-foreground",
        className,
      )}
    >
      <div className="airmail-edge h-[3px] shrink-0 opacity-80" />

      <div className="flex h-[68px] shrink-0 items-center px-5">
        <Link href="/dashboard" onClick={onNavigate} className="leading-none">
          <Logo tone="light" />
          <span className="mt-1 block pl-[42px] text-[10px] tracking-[0.14em] text-white/35">
            DISPATCH DESK
          </span>
        </Link>
      </div>

      <div className="px-3">
        <Link
          href="/dashboard/scrape"
          onClick={onNavigate}
          className="flex h-9 items-center justify-center gap-2 rounded-[3px] bg-[#e9e7d8] text-[13px] font-medium text-[#122b21] transition hover:bg-[#f2f0e5]"
        >
          <Plus className="size-4" />
          Start a scrape
        </Link>
      </div>

      <nav className="mt-7 flex-1 overflow-y-auto px-3">
        <p className="mb-2 flex items-center gap-2 px-2.5 text-[11px] text-white/35">
          Workspace
          <span className="h-px flex-1 bg-white/10" />
        </p>
        <div className="space-y-0.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/dashboard"
                ? pathname === "/dashboard"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onNavigate}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "group relative flex items-center gap-3 rounded-[3px] px-2.5 py-2 text-[13px] transition-colors",
                  active
                    ? "bg-sidebar-active font-medium text-white"
                    : "text-sidebar-foreground hover:bg-white/[0.05] hover:text-white",
                )}
              >
                <span
                  className={cn(
                    "absolute inset-y-1 left-0 w-[2px] rounded-full",
                    active ? "bg-[#9fd9bc]" : "bg-transparent",
                  )}
                />
                <Icon
                  className={cn(
                    "size-4",
                    active
                      ? "text-[#9fd9bc]"
                      : "text-white/40 group-hover:text-white/70",
                  )}
                />
                {item.label}
                {item.label === "Applications" ? (
                  <span className="ml-auto rounded-[2px] border border-white/10 px-1.5 py-px text-[10px] tabular-nums text-white/40">
                    {stats.totalApplications}
                  </span>
                ) : null}
              </Link>
            );
          })}
        </div>
      </nav>

      <div className="m-3 mt-4 border border-white/10">
        <div className="airmail-edge h-[3px] opacity-70" />
        <div className="bg-white/[0.03] p-3">
          <div className="flex items-center justify-between">
            <p className="text-[10px] tracking-[0.14em] text-white/40">
              THIS MONTH
            </p>
            <Link
              href="/dashboard/applications"
              onClick={onNavigate}
              className="text-white/30 transition hover:text-white/70"
              aria-label="Open applications"
            >
              <ArrowUpRight className="size-3.5" />
            </Link>
          </div>
          <div className="mt-2.5 grid grid-cols-2 gap-2">
            <div>
              <p className="font-display text-[22px] leading-none text-white">
                {formatNumber(stats.emailsSent)}
              </p>
              <p className="mt-1 text-[10px] text-white/40">Emails sent</p>
            </div>
            <div>
              <p className="font-display text-[22px] leading-none text-white">
                {formatNumber(stats.tailoredResumes)}
              </p>
              <p className="mt-1 text-[10px] text-white/40">Resumes tailored</p>
            </div>
          </div>
          <div className="mt-3 h-px bg-white/10">
            <div
              className="h-px bg-[#9fd9bc]"
              style={{ width: `${stats.tailoredRate}%` }}
            />
          </div>
          <p className="mt-1.5 text-[10px] text-white/35">
            {stats.tailoredRate}% of sends were tailored
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2.5 border-t border-white/10 p-3">
        <span className="flex size-8 items-center justify-center rounded-[2px] border border-white/15 text-[11px] font-medium text-[#cfe4d7]">
          {candidate ? initials(candidate.name) : "—"}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs font-medium text-white">
            {candidate?.name ?? "No profile yet"}
          </p>
          <p className="truncate text-[10px] text-white/35">
            {candidate?.email ?? "Upload a resume to get started"}
          </p>
        </div>
        <button
          type="button"
          onClick={signOut}
          aria-label="Sign out"
          className="rounded-[2px] p-1.5 text-white/35 transition hover:bg-white/10 hover:text-white"
        >
          <LogOut className="size-4" />
        </button>
      </div>
    </aside>
  );
}
