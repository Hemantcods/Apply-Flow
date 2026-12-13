"use client";

import { Menu, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { ThemeToggle } from "@/components/layout/theme-toggle";
import { UserMenu } from "@/components/layout/user-menu";
import { Button } from "@/components/ui/button";
import type { Candidate, SystemStatus } from "@/types";

export function Topbar({
  onOpenMenu,
  candidate,
  system,
}: {
  onOpenMenu: () => void;
  candidate: Candidate | null;
  system: SystemStatus;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const q = query.trim();
    router.push(
      q ? `/dashboard/jobs?q=${encodeURIComponent(q)}` : "/dashboard/jobs",
    );
  }

  const healthy =
    system.database === "ok" &&
    system.gmail === "connected" &&
    system.linkedin !== "missing";

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-border bg-background/90 px-4 backdrop-blur-xl sm:px-6">
      <Button
        variant="outline"
        size="icon-sm"
        className="lg:hidden"
        onClick={onOpenMenu}
        aria-label="Open navigation"
      >
        <Menu />
      </Button>

      <form
        onSubmit={onSubmit}
        className="relative hidden max-w-sm flex-1 md:block"
      >
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Find a role, company, or recruiter"
          className="h-8 w-full rounded-[3px] border border-input bg-card pl-9 pr-14 text-[13px] outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-primary/60 focus-visible:ring-2 focus-visible:ring-ring/20"
        />
        <kbd className="pointer-events-none absolute right-2 top-1/2 hidden -translate-y-1/2 rounded-[2px] border border-border bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground sm:block">
          ⌘K
        </kbd>
      </form>

      <div className="ml-auto flex items-center gap-2 sm:gap-3">
        <span
          className={
            healthy
              ? "hidden items-center gap-2 border border-success/25 bg-success/[0.07] px-2.5 py-1 text-[11px] font-medium text-success sm:inline-flex"
              : "hidden items-center gap-2 border border-warning/30 bg-warning/[0.08] px-2.5 py-1 text-[11px] font-medium text-warning sm:inline-flex"
          }
        >
          <span className="relative flex size-1.5">
            <span
              className={
                healthy
                  ? "absolute inline-flex size-full animate-pulse-ring rounded-full bg-success"
                  : "absolute inline-flex size-full rounded-full bg-warning"
              }
            />
            <span
              className={
                healthy
                  ? "relative inline-flex size-1.5 rounded-full bg-success"
                  : "relative inline-flex size-1.5 rounded-full bg-warning"
              }
            />
          </span>
          {healthy ? "All systems go" : "Needs attention"}
        </span>
        <ThemeToggle className="hidden sm:flex" />
        <UserMenu candidate={candidate} />
      </div>
    </header>
  );
}
