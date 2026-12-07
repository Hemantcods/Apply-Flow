import type { Metadata } from "next";
import { CalendarCheck2, FilePenLine, MailCheck, Reply } from "lucide-react";
import Link from "next/link";

import { ApplicationsExplorer } from "@/components/applications/applications-explorer";
import { StatCard } from "@/components/dashboard/stat-card";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { applications, stats } from "@/data/mock";
import { formatNumber } from "@/lib/format";

export const metadata: Metadata = {
  title: "Applications",
};

export default function ApplicationsPage() {
  return (
    <>
      <PageHeader
        eyebrow="Tracker"
        title="Applications"
        description="Every tailored resume JobPilot has emailed, with the exact message that was sent and a preview of the resume attached."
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
        <ApplicationsExplorer data={applications} />
      </div>
    </>
  );
}
