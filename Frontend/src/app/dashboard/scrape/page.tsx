import type { Metadata } from "next";
import {
  AlertCircle,
  BriefcaseBusiness,
  Clock3,
  Database,
  Radar,
} from "lucide-react";
import Link from "next/link";

import { StatCard } from "@/components/dashboard/stat-card";
import { PageHeader } from "@/components/layout/page-header";
import { ScrapeRunForm } from "@/components/scrape/scrape-run-form";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { scrapeStatusMeta } from "@/lib/constants";
import {
  getScrapeJobs,
  getScrapeJobStats,
  getSystemStatus,
  toScrapeRun,
} from "@/lib/data";
import { formatDurationMs, formatNumber, timeAgo } from "@/lib/format";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Scrape",
};

export default async function ScrapePage() {
  const [scrapePage, stats, system] = await Promise.all([
    getScrapeJobs({ pageSize: 100, sort: "-createdAt" }),
    getScrapeJobStats(7),
    getSystemStatus(),
  ]);
  const runs = scrapePage.items.map(toScrapeRun);

  return (
    <>
      <PageHeader
        eyebrow="Intake"
        title="Scrape"
        description="Read the last day of LinkedIn hiring posts, keep the ones with a recruiter address, and turn them into structured roles."
        actions={
          <Button asChild variant="outline">
            <Link href="/dashboard/jobs">Review jobs</Link>
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Scrape runs"
          value={formatNumber(stats.runs)}
          icon={Radar}
          hint="Last 7 days"
          accent="primary"
        />
        <StatCard
          label="Posts scanned"
          value={formatNumber(stats.postsScanned)}
          icon={Database}
          hint={`${formatNumber(stats.postsKept)} kept for contact`}
          accent="airmail"
        />
        <StatCard
          label="Jobs created"
          value={formatNumber(stats.jobsCreated)}
          icon={BriefcaseBusiness}
          hint="Extracted by AI"
          accent="brass"
        />
        <StatCard
          label="Avg duration"
          value={stats.avgDurationMs ? formatDurationMs(stats.avgDurationMs) : "—"}
          icon={Clock3}
          hint="Per completed run"
          accent="primary"
        />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <ScrapeRunForm />
        </div>

        <Card className="h-full">
          <CardHeader className="border-b border-border/70 pb-3">
            <CardTitle>Before you scrape</CardTitle>
            <CardDescription>Session and safety checks.</CardDescription>
          </CardHeader>
          <CardContent className="pt-1">
            <div>
              {[
                {
                  label: "LinkedIn session",
                  detail:
                    system.linkedin === "connected"
                      ? "Cookie is fresh"
                      : system.linkedin === "expired"
                        ? "Session expired"
                        : "Needs reconnecting",
                  ok: system.linkedin === "connected",
                },
                {
                  label: "Gmail sender",
                  detail:
                    system.gmail === "connected"
                      ? "Ready to send"
                      : "Not configured",
                  ok: system.gmail === "connected",
                },
                {
                  label: "AI extraction",
                  detail:
                    system.ai === "operational" ? "Model responding" : "Degraded",
                  ok: system.ai === "operational",
                },
              ].map((row) => (
                <div
                  key={row.label}
                  className="ledger-row flex items-center justify-between gap-3 py-2.5"
                >
                  <span className="flex items-center gap-2.5">
                    <span
                      className={cn(
                        "size-1.5",
                        row.ok ? "bg-success" : "bg-warning",
                      )}
                    />
                    <span>
                      <span className="block text-[13px] font-medium">
                        {row.label}
                      </span>
                      <span className="block text-[11px] text-muted-foreground">
                        {row.detail}
                      </span>
                    </span>
                  </span>
                  <Badge variant={row.ok ? "success" : "warning"}>
                    {row.ok ? "Ready" : "Check"}
                  </Badge>
                </div>
              ))}
            </div>

            <div className="mt-4 border border-warning/30 bg-warning/[0.06] p-3 text-[11px] text-warning">
              <p className="flex items-center gap-1.5 font-medium">
                <AlertCircle className="size-3.5" />
                A scrape takes one to three minutes
              </p>
              <p className="mt-1 leading-relaxed text-foreground/70">
                A headed browser opens on the server. Keep the backend running
                and the LinkedIn session fresh while it reads.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="mt-4">
        <CardHeader className="flex-row items-start justify-between border-b border-border/70 pb-3">
          <div>
            <CardTitle>Scrape history</CardTitle>
            <CardDescription>Every run, with what it found and kept.</CardDescription>
          </div>
          <Badge variant="muted">{runs.length} runs</Badge>
        </CardHeader>
        <CardContent className="px-0 pb-0">
          {runs.length === 0 ? (
            <p className="px-6 py-10 text-center text-[12px] text-muted-foreground">
              No scrape runs yet. Start one above to fill the pipeline.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>Query</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="hidden sm:table-cell">Found</TableHead>
                  <TableHead className="hidden sm:table-cell">Kept</TableHead>
                  <TableHead className="hidden md:table-cell">Jobs</TableHead>
                  <TableHead className="hidden lg:table-cell">Started</TableHead>
                  <TableHead className="hidden lg:table-cell">Duration</TableHead>
                  <TableHead className="w-20" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {runs.map((run) => {
                  const meta = scrapeStatusMeta[run.status];
                  return (
                    <TableRow key={run.id}>
                      <TableCell>
                        <p className="text-[13px] font-medium">{run.query}</p>
                        <p className="font-mono text-[10px] text-muted-foreground">
                          {run.id}
                        </p>
                      </TableCell>
                      <TableCell>
                        <span
                          className={cn(
                            "inline-flex items-center gap-1.5 rounded-[2px] border px-1.5 py-0.5 text-[11px] font-medium",
                            meta.className,
                          )}
                        >
                          <span className={cn("size-1.5", meta.dot)} />
                          {meta.label}
                        </span>
                      </TableCell>
                      <TableCell className="hidden font-mono text-[12px] tabular-nums sm:table-cell">
                        {run.postsFound}
                      </TableCell>
                      <TableCell className="hidden font-mono text-[12px] tabular-nums sm:table-cell">
                        {run.postsKept}
                      </TableCell>
                      <TableCell className="hidden font-mono text-[12px] tabular-nums md:table-cell">
                        {run.jobsCreated}
                      </TableCell>
                      <TableCell className="hidden text-[12px] text-muted-foreground lg:table-cell">
                        {timeAgo(run.startedAt)}
                      </TableCell>
                      <TableCell className="hidden font-mono text-[12px] text-muted-foreground lg:table-cell">
                        {run.duration}
                      </TableCell>
                      <TableCell>
                        {run.status === "failed" ? (
                          <span
                            title={run.error}
                            className="inline-flex items-center gap-1 text-[11px] text-destructive"
                          >
                            <AlertCircle className="size-3.5" />
                            Error
                          </span>
                        ) : (
                          <Button asChild variant="ghost" size="sm">
                            <Link href="/dashboard/jobs">View</Link>
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </>
  );
}
