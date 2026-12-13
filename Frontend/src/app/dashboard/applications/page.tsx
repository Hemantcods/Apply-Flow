import type { Metadata } from "next";
import { CalendarCheck2, FilePenLine, MailCheck, Reply } from "lucide-react";
import Link from "next/link";

import { ApplicationsExplorer } from "@/components/applications/applications-explorer";
import { StatCard } from "@/components/dashboard/stat-card";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { getApplicationStats, getApplications, getCandidate } from "@/lib/data";
import { formatNumber } from "@/lib/format";

export const metadata: Metadata = {
  title: "Applications",
};

export default async function ApplicationsPage() {
  const [applicationsPage, statsResponse, candidate] = await Promise.all([
    getApplications({ pageSize: 100, sort: "-appliedAt" }),
    getApplicationStats(),
    getCandidate(),
  ]);
  const stats = statsResponse.stats;

  return (
    <>
      <PageHeader
        eyebrow="Tracker"
        title="Applications"
        description="Every tailored resume ApplyFlow has emailed, with the exact message that was sent and a preview of the resume attached."
        actions={
          <Button asChild variant="outline">
            <Link href="/dashboard/jobs">Browse jobs</Link>
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Emails sent"
          value={formatNumber(stats.emailsSent)}
          icon={MailCheck}
          hint={`${stats.failed} failed of ${stats.totalApplications} attempts`}
          accent="airmail"
        />
        <StatCard
          label="Tailored resumes"
          value={formatNumber(stats.tailoredResumes)}
          icon={FilePenLine}
          hint={`${stats.tailoredRate}% of sends`}
          accent="primary"
        />
        <StatCard
          label="Replies"
          value={formatNumber(stats.replies)}
          icon={Reply}
          hint={`${stats.replyRate}% reply rate`}
          accent="brass"
        />
        <StatCard
          label="Interviews"
          value={formatNumber(stats.interviews)}
          icon={CalendarCheck2}
          hint={`${stats.offers} offer received`}
          accent="primary"
        />
      </div>

      <div className="mt-4">
        {candidate ? (
          <ApplicationsExplorer
            data={applicationsPage.items}
            candidate={candidate}
          />
        ) : (
          <div className="rounded-[2px] border border-border bg-card px-6 py-16 text-center">
            <p className="text-sm font-medium">No candidate profile yet</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Upload a base resume before sending applications.
            </p>
            <Button asChild variant="outline" size="sm" className="mt-4">
              <Link href="/dashboard/candidates">Upload a resume</Link>
            </Button>
          </div>
        )}
      </div>
    </>
  );
}
