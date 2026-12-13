import { ArrowDown, CheckCircle2, FileText, Reply } from "lucide-react";
import Link from "next/link";

import { CompanyMark } from "@/components/brand/company-mark";
import { StatusBadge } from "@/components/applications/status-badge";
import { Button } from "@/components/ui/button";
import { applications, dailyVolume, stats } from "@/data/mock";
import { formatNumber, timeAgo } from "@/lib/format";

const recent = applications.slice(0, 4);

export function Hero() {
  const maxSent = Math.max(...dailyVolume.map((point) => point.sent), 1);

  return (
    <section className="relative overflow-hidden border-b border-border">
      <div className="pointer-events-none absolute inset-y-0 right-0 hidden w-1/2 dispatch-grid opacity-40 lg:block" />

      <div className="relative mx-auto max-w-7xl px-4 pb-20 pt-14 sm:px-6 lg:px-8 lg:pb-24 lg:pt-20">
        <div className="grid items-center gap-14 lg:grid-cols-[1.02fr_0.98fr] lg:gap-16">
          <div className="animate-fade-up">
            <div className="flex items-center gap-3">
              <span className="stamp-mark -rotate-2 border-stamp px-2 py-0.5 text-[10px] text-stamp">
                Live desk
              </span>
              <span className="text-[12px] text-muted-foreground">
                A working job-search desk, loaded with sample data
              </span>
            </div>

            <h1 className="mt-6 max-w-xl text-balance font-display text-[42px] font-medium leading-[0.98] tracking-[-0.03em] sm:text-[54px] lg:text-[62px]">
              Every application, sent and accounted for.
            </h1>

            <p className="mt-5 max-w-xl text-pretty text-[15px] leading-relaxed text-muted-foreground sm:text-base">
              ApplyFlow reads fresh LinkedIn hiring posts, writes a resume for each
              role, sends the email from your own inbox, and files the receipt. You
              review the batch before anything leaves the desk.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-2.5">
              <Button asChild size="lg">
                <Link href="/login">Open the desk</Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <a href="#preview">
                  See a real application
                  <ArrowDown />
                </a>
              </Button>
            </div>

            <div className="mt-10 grid max-w-lg grid-cols-3 border-t border-border">
              {[
                { value: stats.emailsSent, label: "emails sent" },
                { value: stats.tailoredResumes, label: "resumes tailored" },
                { value: stats.replies, label: "recruiter replies" },
              ].map((item, index) => (
                <div
                  key={item.label}
                  className={
                    index > 0 ? "border-l border-border pl-4 pt-4" : "pt-4"
                  }
                >
                  <p className="font-display text-[30px] leading-none text-foreground">
                    {formatNumber(item.value)}
                  </p>
                  <p className="mt-1.5 text-[12px] leading-snug text-muted-foreground">
                    {item.label}
                  </p>
                </div>
              ))}
            </div>

            <p className="mt-5 text-[12px] text-muted-foreground">
              Sample figures shown here. The workspace itself runs on your machine
              and connects to your own inbox and LinkedIn session.
            </p>
          </div>

          <div
            className="relative animate-settle delay-150"
            style={{ "--rest-rotate": "-1.1deg" } as React.CSSProperties}
          >
            <div className="absolute inset-x-5 -top-4 h-full rotate-[1.8deg] border border-border bg-card/70" />
            <div className="absolute inset-x-9 -top-7 h-full rotate-[-0.6deg] border border-border bg-card/40" />

            <div className="paper-sheet relative">
              <div className="airmail-edge h-[4px]" />

              <div className="flex items-start justify-between gap-4 border-b border-border px-5 py-4 sm:px-6">
                <div>
                  <p className="text-[10px] tracking-[0.16em] text-muted-foreground">
                    OUTBOX LEDGER
                  </p>
                  <p className="mt-1 font-display text-[21px] leading-none text-foreground">
                    Monday, 7 December
                  </p>
                </div>
                <span className="stamp-mark shrink-0 rotate-[3deg] border-primary px-2 py-1 text-[10px] text-primary">
                  Dispatched · {formatNumber(stats.emailsSent)}
                </span>
              </div>

              <div className="grid grid-cols-[1fr_auto] items-center gap-3 border-b border-border bg-muted/30 px-5 py-2 text-[10px] text-muted-foreground sm:px-6">
                <span>Recipient and role</span>
                <span>Status</span>
              </div>

              <div className="divide-y divide-border/70">
                {recent.map((app, index) => (
                  <div
                    key={app.id}
                    className="grid grid-cols-[1fr_auto] items-center gap-3 px-5 py-3 sm:px-6"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="w-3 shrink-0 font-mono text-[10px] text-muted-foreground/70">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <CompanyMark
                        name={app.company}
                        color={app.companyColor}
                        className="size-7"
                      />
                      <div className="min-w-0">
                        <p className="truncate text-[13px] font-medium text-foreground">
                          {app.jobTitle}
                        </p>
                        <p className="truncate text-[11px] text-muted-foreground">
                          {app.company} — {app.recruiterEmail}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="hidden text-[10px] text-muted-foreground sm:inline">
                        {timeAgo(app.sentAt)}
                      </span>
                      <StatusBadge status={app.status} className="text-[10px]" />
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-end justify-between gap-4 border-t border-border px-5 py-4 sm:px-6">
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] tracking-[0.14em] text-muted-foreground">
                    DAILY SEND VOLUME
                  </p>
                  <div className="mt-2 flex h-9 items-end gap-1">
                    {dailyVolume.map((point) => (
                      <div
                        key={point.date}
                        className="min-w-0 flex-1 bg-primary/70"
                        style={{
                          height: `${Math.max(10, (point.sent / maxSent) * 100)}%`,
                        }}
                        title={`${point.label}: ${point.sent} sent`}
                      />
                    ))}
                  </div>
                </div>
                <div className="flex items-center gap-2 border-l border-border pl-4 text-[11px] text-muted-foreground">
                  <FileText className="size-3.5 text-primary" />
                  {formatNumber(stats.tailoredResumes)} tailored attachments
                </div>
              </div>
            </div>

            <div
              className="absolute -bottom-5 -left-4 hidden w-56 animate-fade-up border border-border bg-card px-3 py-2.5 shadow-[var(--sheet-shadow)] sm:block"
              style={{ animationDelay: "450ms" }}
            >
              <div className="flex items-center gap-2">
                <CheckCircle2 className="size-3.5 text-success" />
                <p className="text-[11px] font-medium text-foreground">
                  Resume tailored for Stripe
                </p>
              </div>
              <p className="mt-1 pl-[22px] text-[10px] text-muted-foreground">
                Summary, skills and project bullets rewritten.
              </p>
            </div>

            <div
              className="absolute -right-3 -top-6 hidden animate-fade-up items-center gap-2 border border-border bg-card px-2.5 py-2 shadow-[var(--sheet-shadow)] sm:flex"
              style={{ animationDelay: "550ms" }}
            >
              <Reply className="size-3.5 text-airmail" />
              <div>
                <p className="text-[11px] font-medium leading-none text-foreground">
                  New reply
                </p>
                <p className="mt-1 text-[10px] text-muted-foreground">
                  Datadog recruiter
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
