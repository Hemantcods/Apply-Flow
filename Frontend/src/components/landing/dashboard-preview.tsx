import {
  BriefcaseBusiness,
  FileText,
  LayoutDashboard,
  Mail,
  Radar,
  Settings,
  Sparkles,
} from "lucide-react";

import { CompanyMark } from "@/components/brand/company-mark";
import { StatusBadge } from "@/components/applications/status-badge";
import { applications, dailyVolume, stats } from "@/data/mock";
import { formatNumber, timeAgo } from "@/lib/format";

const nav = [
  { label: "Overview", icon: LayoutDashboard },
  { label: "Scrape", icon: Radar },
  { label: "Jobs", icon: BriefcaseBusiness },
  { label: "Applications", icon: Mail, active: true },
  { label: "Resume", icon: FileText },
  { label: "Settings", icon: Settings },
];

export function DashboardPreview() {
  const maxSent = Math.max(...dailyVolume.map((point) => point.sent), 1);

  return (
    <section id="preview" className="border-b border-border py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="flex items-center gap-2 text-[13px] text-primary">
            <span className="h-px w-5 bg-primary/50" />
            <span className="font-display italic">The desk, in practice</span>
          </p>
          <h2 className="mt-4 font-display text-[34px] font-medium leading-[1.02] tracking-[-0.025em] sm:text-[42px]">
            What did I send, and what happened next?
          </h2>
          <p className="mt-4 text-[15px] leading-relaxed text-muted-foreground">
            This is the actual demo workspace — 128 applications, each with the
            email that went out and the resume that was attached.
          </p>
        </div>

        <div className="relative mt-12">
          <div className="absolute inset-x-8 -bottom-3 top-8 rotate-[0.5deg] border border-border bg-card/50" />

          <div className="paper-sheet relative overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/35 px-4 py-2.5">
              <span className="text-[10px] tracking-[0.16em] text-muted-foreground">
                APPLICATIONS / CASE FILE
              </span>
              <span className="stamp-mark -rotate-1 border-primary px-2 py-0.5 text-[10px] text-primary">
                Filed · {formatNumber(stats.totalApplications)}
              </span>
            </div>

            <div className="grid lg:grid-cols-[196px_1fr]">
              <aside className="hidden bg-sidebar p-3 text-sidebar-foreground lg:block">
                <div className="flex items-center gap-2 px-2 py-2">
                  <span className="flex size-6 items-center justify-center border border-white/20 text-[10px] text-white">
                    JP
                  </span>
                  <span className="font-display text-[15px] font-semibold text-white">
                    JobPilot
                  </span>
                </div>
                <div className="mt-3 space-y-0.5 border-t border-white/10 pt-3">
                  {nav.map((item) => {
                    const Icon = item.icon;
                    return (
                      <div
                        key={item.label}
                        className={`flex items-center gap-2.5 px-2 py-1.5 text-[11px] ${
                          item.active
                            ? "bg-sidebar-active text-white"
                            : "text-white/45"
                        }`}
                      >
                        <Icon className="size-3.5" />
                        {item.label}
                      </div>
                    );
                  })}
                </div>
                <div className="mt-6 border border-white/10 p-2.5">
                  <p className="text-[9px] tracking-[0.12em] text-white/35">
                    EMAILS SENT
                  </p>
                  <p className="font-display text-[22px] text-white">
                    {stats.emailsSent}
                  </p>
                  <div className="mt-2 flex h-7 items-end gap-0.5">
                    {dailyVolume.map((point) => (
                      <div
                        key={point.date}
                        className="flex-1 bg-[#9fd9bc]/75"
                        style={{
                          height: `${Math.max(12, (point.sent / maxSent) * 100)}%`,
                        }}
                      />
                    ))}
                  </div>
                </div>
              </aside>

              <div className="min-w-0 bg-card p-4 sm:p-6">
                <div className="flex flex-wrap items-end justify-between gap-3 border-b border-border pb-4">
                  <div>
                    <p className="text-[10px] tracking-[0.14em] text-muted-foreground">
                      APPLICATIONS
                    </p>
                    <h3 className="mt-1 font-display text-[22px] leading-none text-foreground">
                      Sent emails and tailored resumes
                    </h3>
                  </div>
                  <div className="flex gap-2">
                    <span className="border border-border px-2 py-1 text-[10px] text-muted-foreground">
                      Last 30 days
                    </span>
                    <span className="bg-primary px-2 py-1 text-[10px] font-medium text-primary-foreground">
                      Export
                    </span>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-2 border-y border-border sm:grid-cols-4">
                  {[
                    { label: "Emails sent", value: stats.emailsSent },
                    { label: "Tailored", value: stats.tailoredResumes },
                    { label: "Replies", value: stats.replies },
                    { label: "Interviews", value: stats.interviews },
                  ].map((item, index) => (
                    <div
                      key={item.label}
                      className={`py-3 ${index > 0 ? "border-l border-border pl-3" : ""}`}
                    >
                      <p className="text-[10px] text-muted-foreground">
                        {item.label}
                      </p>
                      <p className="mt-0.5 font-display text-[22px] leading-none text-foreground">
                        {formatNumber(item.value)}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="mt-4 border border-border">
                  <div className="grid grid-cols-[1fr_auto] gap-3 border-b border-border bg-muted/35 px-3 py-1.5 text-[9px] text-muted-foreground sm:grid-cols-[1.5fr_1fr_auto_auto]">
                    <span>Role</span>
                    <span className="hidden sm:block">Recruiter</span>
                    <span>Resume</span>
                    <span>Status</span>
                  </div>
                  {applications.slice(0, 5).map((app) => (
                    <div
                      key={app.id}
                      className="grid grid-cols-[1fr_auto] items-center gap-3 border-b border-border/60 px-3 py-2.5 last:border-0 sm:grid-cols-[1.5fr_1fr_auto_auto]"
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <CompanyMark
                          name={app.company}
                          color={app.companyColor}
                          className="size-6 text-[11px]"
                        />
                        <div className="min-w-0">
                          <p className="truncate text-[11px] font-medium text-foreground">
                            {app.jobTitle}
                          </p>
                          <p className="truncate text-[10px] text-muted-foreground">
                            {app.company} — {timeAgo(app.sentAt)}
                          </p>
                        </div>
                      </div>
                      <p className="hidden truncate text-[10px] text-muted-foreground sm:block">
                        {app.recruiterEmail}
                      </p>
                      <span className="hidden border border-success/30 px-1.5 py-0.5 text-[9px] font-medium text-success sm:inline-flex">
                        {app.tailored ? "Tailored" : "Base"}
                      </span>
                      <StatusBadge status={app.status} className="text-[9px]" />
                    </div>
                  ))}
                </div>

                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <div className="border border-border p-3">
                    <div className="flex items-center justify-between">
                      <p className="text-[11px] font-medium text-foreground">
                        Daily send volume
                      </p>
                      <span className="text-[10px] text-muted-foreground">
                        14 days
                      </span>
                    </div>
                    <div className="mt-3 flex h-16 items-end gap-1">
                      {dailyVolume.map((point) => (
                        <div
                          key={point.date}
                          className="flex-1 bg-primary/65"
                          style={{
                            height: `${Math.max(8, (point.sent / maxSent) * 100)}%`,
                          }}
                        />
                      ))}
                    </div>
                  </div>

                  <div className="border border-border p-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-[11px] font-medium text-foreground">
                        Tailored resume — {applications[0].company}
                      </p>
                      <span className="flex shrink-0 items-center gap-1 text-[9px] text-primary">
                        <Sparkles className="size-2.5" />
                        AI
                      </span>
                    </div>
                    <p className="mt-2 line-clamp-3 text-[10px] leading-relaxed text-muted-foreground">
                      {applications[0].tailoredSummary}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1">
                      {applications[0].matchedSkills.slice(0, 4).map((skill) => (
                        <span
                          key={skill}
                          className="border border-primary/20 bg-primary/[0.06] px-1.5 py-0.5 text-[9px] text-primary"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-wrap items-center gap-x-7 gap-y-3 text-[12px] text-muted-foreground">
          <span className="tracking-[0.12em]">SAMPLE COMPANIES</span>
          {["Stripe", "Vercel", "Linear", "Notion", "Figma", "Datadog"].map(
            (name) => (
              <span key={name} className="font-medium text-foreground/70">
                {name}
              </span>
            ),
          )}
        </div>
      </div>
    </section>
  );
}
