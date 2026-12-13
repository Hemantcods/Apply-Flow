import { redirect } from "next/navigation";

import { DashboardShell } from "@/components/layout/dashboard-shell";
import { emptyStats, getCandidate, getDashboardSummary } from "@/lib/data";
import { verifySession } from "@/lib/api/server";
import type { Candidate, DashboardStats, SystemStatus } from "@/types";

const FALLBACK_SYSTEM: SystemStatus = {
  linkedin: "missing",
  gmail: "error",
  ai: "degraded",
  database: "error",
  lastCheckedAt: new Date().toISOString(),
  version: "—",
  uptimeSeconds: 0,
};

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  if (!(await verifySession())) {
    redirect("/login");
  }

  const [candidate, summary] = await Promise.all([
    getCandidate().catch(() => null as Candidate | null),
    getDashboardSummary().catch(() => null),
  ]);

  const stats: DashboardStats = summary?.stats ?? emptyStats();
  const system: SystemStatus = summary?.system ?? FALLBACK_SYSTEM;

  return (
    <DashboardShell candidate={candidate} stats={stats} system={system}>
      {children}
    </DashboardShell>
  );
}
