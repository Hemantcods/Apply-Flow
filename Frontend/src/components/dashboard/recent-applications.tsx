import { ArrowRight, ArrowUpRight } from "lucide-react";
import Link from "next/link";

import { CompanyMark } from "@/components/brand/company-mark";
import { StatusBadge } from "@/components/applications/status-badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { timeAgo } from "@/lib/format";
import type { Application } from "@/types";

export function RecentApplications({
  applications,
}: {
  applications: Application[];
}) {
  const recent = applications.slice(0, 6);

  return (
    <Card className="h-full">
      <CardHeader className="flex-row items-start justify-between border-b border-border/70 pb-3">
        <div>
          <CardTitle>Recent applications</CardTitle>
          <p className="mt-1 text-[12px] text-muted-foreground">
            The latest tailored resumes sent from the desk.
          </p>
        </div>
        <Link
          href="/dashboard/applications"
          className="inline-flex shrink-0 items-center gap-1 text-[11px] font-medium text-primary hover:underline"
        >
          View all
          <ArrowRight className="size-3" />
        </Link>
      </CardHeader>
      <CardContent className="px-0 pb-0">
        {recent.length === 0 ? (
          <p className="px-6 py-10 text-center text-[12px] text-muted-foreground">
            No applications yet. Apply to a job to send the first one.
          </p>
        ) : (
          <div>
            {recent.map((app) => (
              <Link
                key={app.id}
                href="/dashboard/applications"
                className="ledger-row flex items-center gap-3 px-5 py-3 transition-colors hover:bg-muted/40 sm:px-6"
              >
                <CompanyMark name={app.company} color={app.companyColor} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-medium text-foreground">
                    {app.jobTitle}
                  </p>
                  <p className="truncate text-[11px] text-muted-foreground">
                    {app.company} — {app.recruiterEmail}
                  </p>
                </div>
                <div className="hidden sm:block">
                  <StatusBadge status={app.status} />
                </div>
                <span className="flex w-16 shrink-0 items-center justify-end gap-1 text-[10px] text-muted-foreground">
                  {timeAgo(app.sentAt)}
                  <ArrowUpRight className="size-3" />
                </span>
              </Link>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
