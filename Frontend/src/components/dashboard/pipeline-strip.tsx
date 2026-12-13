import {
  ArrowRight,
  BriefcaseBusiness,
  FilePenLine,
  MailCheck,
  Radar,
  Reply,
} from "lucide-react";
import Link from "next/link";

import { Card, CardContent } from "@/components/ui/card";
import { formatNumber } from "@/lib/format";
import type { PipelineStats } from "@/types";

export function PipelineStrip({ pipeline }: { pipeline: PipelineStats }) {
  const stages = [
    {
      label: "Scrape",
      value: pipeline.postsScanned,
      suffix: "posts",
      icon: Radar,
      href: "/dashboard/scrape",
      tone: "text-airmail",
    },
    {
      label: "Extract",
      value: pipeline.activeJobs,
      suffix: "jobs",
      icon: BriefcaseBusiness,
      href: "/dashboard/jobs",
      tone: "text-airmail",
    },
    {
      label: "Tailor",
      value: pipeline.tailoredResumes,
      suffix: "resumes",
      icon: FilePenLine,
      href: "/dashboard/applications",
      tone: "text-primary",
    },
    {
      label: "Send",
      value: pipeline.emailsSent,
      suffix: "emails",
      icon: MailCheck,
      href: "/dashboard/applications",
      tone: "text-primary",
    },
    {
      label: "Track",
      value: pipeline.replies,
      suffix: "replies",
      icon: Reply,
      href: "/dashboard/applications",
      tone: "text-brass",
    },
  ];

  return (
    <Card>
      <CardContent className="p-0">
        <div className="flex flex-col sm:flex-row">
          <div className="flex items-center border-b border-border px-4 py-2.5 sm:w-24 sm:border-b-0 sm:border-r">
            <p className="text-[10px] tracking-[0.14em] text-muted-foreground">
              PIPELINE
            </p>
          </div>
          <div className="flex flex-1 flex-col divide-y divide-border sm:flex-row sm:divide-x sm:divide-y-0">
            {stages.map((stage, index) => {
              const Icon = stage.icon;
              return (
                <div key={stage.label} className="flex flex-1 items-center">
                  <Link
                    href={stage.href}
                    className="group flex min-w-0 flex-1 items-center gap-2.5 px-3 py-2.5 transition-colors hover:bg-muted/50"
                  >
                    <span className="flex size-7 shrink-0 items-center justify-center border border-border bg-background">
                      <Icon className={`size-3.5 ${stage.tone}`} />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-[10px] text-muted-foreground">
                        {stage.label}
                      </span>
                      <span className="block truncate font-display text-[17px] leading-tight text-foreground">
                        {formatNumber(stage.value)}{" "}
                        <span className="text-[10px] font-normal text-muted-foreground">
                          {stage.suffix}
                        </span>
                      </span>
                    </span>
                  </Link>
                  {index < stages.length - 1 ? (
                    <ArrowRight className="mr-1 hidden size-3 shrink-0 text-border sm:block" />
                  ) : null}
                </div>
              );
            })}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
