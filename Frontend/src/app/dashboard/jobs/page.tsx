import type { Metadata } from "next";
import { BriefcaseBusiness, MailCheck, Send } from "lucide-react";
import Link from "next/link";

import { StatCard } from "@/components/dashboard/stat-card";
import { JobsExplorer } from "@/components/jobs/jobs-explorer";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { jobs } from "@/data/mock";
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
  const withEmail = jobs.filter((job) => job.recruiterEmail).length;
  const applied = jobs.filter((job) => job.status === "applied").length;

  return (
    <>
      <PageHeader
        eyebrow="Intake"
        title="Jobs"
        description={`${jobs.length} roles extracted from LinkedIn hiring posts. ${withEmail} include a recruiter email, so they are ready to answer.`}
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
          value={formatNumber(jobs.length)}
          icon={BriefcaseBusiness}
          hint="Across 7 scrape runs"
          accent="primary"
        />
        <StatCard
          label="With recruiter email"
          value={formatNumber(withEmail)}
          icon={MailCheck}
          hint="Ready to contact"
          accent="airmail"
        />
        <StatCard
          label="Already applied"
          value={formatNumber(applied)}
          icon={Send}
          hint="Tailored resumes sent"
          accent="brass"
        />
      </div>

      <JobsExplorer data={jobs} initialQuery={q ?? ""} />
    </>
  );
}
