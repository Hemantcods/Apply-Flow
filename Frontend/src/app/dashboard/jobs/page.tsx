import type { Metadata } from "next";
import { BriefcaseBusiness, MailCheck, Send } from "lucide-react";
import Link from "next/link";

import { StatCard } from "@/components/dashboard/stat-card";
import { JobsExplorer } from "@/components/jobs/jobs-explorer";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { getJobs, getJobStats } from "@/lib/data";
import { formatNumber } from "@/lib/format";

export const metadata: Metadata = {
  title: "Jobs",
};

export default async function JobsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const [jobsPage, stats] = await Promise.all([
    getJobs({ pageSize: 100, sort: "-postedAt", q }),
    getJobStats(),
  ]);

  return (
    <>
      <PageHeader
        eyebrow="Intake"
        title="Jobs"
        description={`${formatNumber(stats.total)} roles extracted from LinkedIn hiring posts. ${formatNumber(stats.withEmail)} include a recruiter email, so they are ready to answer.`}
        actions={
          <>
            <Button asChild variant="outline">
              <Link href="/dashboard/scrape">View scrape runs</Link>
            </Button>
            <Button asChild>
              <Link href="/dashboard/scrape">
                <BriefcaseBusiness />
                New scrape
              </Link>
            </Button>
          </>
        }
      />

      <div className="mb-4 grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Jobs found"
          value={formatNumber(stats.total)}
          icon={BriefcaseBusiness}
          hint={`Across ${stats.scrapeJobs} scrape${stats.scrapeJobs === 1 ? "" : "s"}`}
          accent="primary"
        />
        <StatCard
          label="With recruiter email"
          value={formatNumber(stats.withEmail)}
          icon={MailCheck}
          hint="Ready to contact"
          accent="airmail"
        />
        <StatCard
          label="Already applied"
          value={formatNumber(stats.applied)}
          icon={Send}
          hint="Tailored resumes sent"
          accent="brass"
        />
      </div>

      <JobsExplorer data={jobsPage.items} initialQuery={q ?? ""} />
    </>
  );
}
