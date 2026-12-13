import { CalendarCheck2, FilePenLine, MailCheck, Plus, Reply } from "lucide-react";
import Link from "next/link";

import { ActivityFeed } from "@/components/dashboard/activity-feed";
import { OutcomeFunnel } from "@/components/dashboard/outcome-funnel";
import { PipelineStrip } from "@/components/dashboard/pipeline-strip";
import { RecentApplications } from "@/components/dashboard/recent-applications";
import { StatCard } from "@/components/dashboard/stat-card";
import { SystemStatusCard } from "@/components/dashboard/system-status";
import { TopCompanies } from "@/components/dashboard/top-companies";
import { VolumeChart } from "@/components/dashboard/volume-chart";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  getActivity,
  getApplications,
  getCandidate,
  getDashboardSummary,
  getFunnel,
  getTimeseries,
  getTopCompanies,
} from "@/lib/data";
import { formatNumber } from "@/lib/format";

export default async function DashboardPage() {
  const [summary, dailyVolume, funnel, topCompanies, activities, recent, candidate] =
    await Promise.all([
      getDashboardSummary(),
      getTimeseries(14),
      getFunnel(),
      getTopCompanies(6),
      getActivity(8),
      getApplications({ pageSize: 6, sort: "-appliedAt" }).then(
        (page) => page.items,
      ),
      getCandidate(),
    ]);

  const stats = summary.stats;
  const greeting = candidate?.name
    ? `Good afternoon, ${candidate.name.split(" ")[0]}`
    : "Good afternoon";
  const weeklySent = dailyVolume
    .slice(-7)
    .reduce((sum, point) => sum + point.sent, 0);

  return (
    <>
      <PageHeader
        eyebrow="Overview"
        title={greeting}
        description={`You have sent ${stats.emailsSent} applications with ${stats.tailoredResumes} tailored resumes. ${stats.replies} recruiters replied, ${stats.interviews} interviews are in play, and ${stats.offers} offer${stats.offers === 1 ? " is" : "s are"} on the table.`}
        actions={
          <>
            <Button asChild variant="outline">
              <Link href="/dashboard/applications">View applications</Link>
            </Button>
            <Button asChild>
              <Link href="/dashboard/scrape">
                <Plus />
                New scrape
              </Link>
            </Button>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Emails sent"
          value={formatNumber(stats.emailsSent)}
          icon={MailCheck}
          hint={
            <>
              <span className="font-medium text-success">
                +{weeklySent} this week
              </span>{" "}
              · {stats.totalApplications} applications
            </>
          }
          accent="airmail"
        />
        <StatCard
          label="Tailored resumes"
          value={formatNumber(stats.tailoredResumes)}
          icon={FilePenLine}
          hint={`${stats.tailoredRate}% of every send was customised`}
          accent="primary"
        />
        <StatCard
          label="Replies"
          value={formatNumber(stats.replies)}
          icon={Reply}
          hint={`${stats.replyRate}% reply rate · ${stats.failed} failed sends`}
          accent="brass"
        />
        <StatCard
          label="Interviews"
          value={formatNumber(stats.interviews)}
          icon={CalendarCheck2}
          hint={`${stats.offers} offer · ${Math.max(0, stats.interviews - stats.offers)} in progress`}
          accent="primary"
        />
      </div>

      <div className="mt-4">
        <PipelineStrip pipeline={summary.pipeline} />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex-row items-start justify-between pb-3">
            <div>
              <CardTitle>Send volume</CardTitle>
              <CardDescription>
                Emails sent and replies received over the last 14 days.
              </CardDescription>
            </div>
            <div className="flex items-center gap-4 text-[11px] text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <span className="size-2 bg-airmail" />
                Sent
              </span>
              <span className="flex items-center gap-1.5">
                <span className="size-2 bg-primary" />
                Replies
              </span>
            </div>
          </CardHeader>
          <CardContent className="pt-1">
            <VolumeChart data={dailyVolume} />
          </CardContent>
        </Card>
        <SystemStatusCard system={summary.system} />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <RecentApplications applications={recent} />
        </div>
        <ActivityFeed activities={activities} />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <OutcomeFunnel stages={funnel} />
        <TopCompanies companies={topCompanies} />
      </div>
    </>
  );
}
