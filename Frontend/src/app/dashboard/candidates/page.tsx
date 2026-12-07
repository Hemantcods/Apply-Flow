import type { Metadata } from "next";
import {
  ArrowRight,
  BriefcaseBusiness,
  GraduationCap,
  Link2,
  Mail,
  MapPin,
  Phone,
  Sparkles,
  Globe,
} from "lucide-react";
import Link from "next/link";

import { ResumeActions } from "@/components/candidates/resume-actions";
import { CompanyMark } from "@/components/brand/company-mark";
import { ResumePaper } from "@/components/resume/resume-paper";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { applications, candidate, stats } from "@/data/mock";
import { formatNumber, initials, timeAgo } from "@/lib/format";

export const metadata: Metadata = {
  title: "Resume",
};

const tailored = applications.filter((app) => app.tailored).slice(0, 5);

export default function CandidatePage() {
  return (
    <>
      <PageHeader
        eyebrow="Profile"
        title="Resume"
        description="The master profile JobPilot uses as the base for every tailored resume, plus the exact document it generated most recently."
        actions={<ResumeActions />}
      />

      <div className="grid gap-4 xl:grid-cols-[1.05fr_1fr]">
        <div className="space-y-4">
          <Card>
            <CardContent className="p-6">
              <div className="flex flex-wrap items-start gap-4">
                <span className="stamp-mark flex size-14 shrink-0 -rotate-2 items-center justify-center border-primary bg-primary/[0.06] font-display text-[22px] text-primary">
                  {initials(candidate.name)}
                </span>
                <div className="min-w-0 flex-1">
                  <h2 className="font-display text-[28px] leading-none tracking-[-0.02em]">
                    {candidate.name}
                  </h2>
                  <p className="mt-1.5 text-[13px] text-muted-foreground">
                    {candidate.headline}
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Mail className="size-3.5" />
                      {candidate.email}
                    </span>
                    <span className="flex items-center gap-1">
                      <Phone className="size-3.5" />
                      {candidate.phone}
                    </span>
                    <span className="flex items-center gap-1">
                      <MapPin className="size-3.5" />
                      {candidate.location}
                    </span>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button asChild variant="outline" size="sm">
                    <a
                      href={`https://${candidate.linkedin}`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <Link2 />
                      LinkedIn
                    </a>
                  </Button>
                  <Button asChild variant="outline" size="sm">
                    <a
                      href={`https://${candidate.website}`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <Globe />
                      Portfolio
                    </a>
                  </Button>
                </div>
              </div>

              <div className="mt-5 border border-border bg-muted/30 p-4">
                <p className="text-[10px] tracking-[0.14em] text-muted-foreground">
                  SUMMARY
                </p>
                <p className="mt-2 text-[13px] leading-relaxed">{candidate.summary}</p>
              </div>

              <div className="mt-5 space-y-3">
                <p className="text-[10px] tracking-[0.14em] text-muted-foreground">
                  SKILLS
                </p>
                {candidate.skills.map((group) => (
                  <div key={group.category} className="flex flex-wrap items-center gap-1.5">
                    <span className="mr-1 w-28 text-[11px] font-medium text-muted-foreground">
                      {group.category}
                    </span>
                    {group.items.map((item) => (
                      <Badge key={item} variant="secondary">
                        {item}
                      </Badge>
                    ))}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <BriefcaseBusiness className="size-4 text-primary" />
                Experience
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-5">
              {candidate.experience.map((job) => (
                <div key={job.company} className="relative border-l border-border pl-4">
                  <span className="absolute -left-[4px] top-1.5 size-2 border border-card bg-primary" />
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="text-[13px] font-medium">
                      {job.role} · <span className="text-muted-foreground">{job.company}</span>
                    </p>
                    <span className="font-mono text-[10px] text-muted-foreground">
                      {job.period}
                    </span>
                  </div>
                  <p className="text-[11px] text-muted-foreground">{job.location}</p>
                  <ul className="mt-2 space-y-1">
                    {job.bullets.map((bullet) => (
                      <li
                        key={bullet}
                        className="flex gap-2 text-[12px] leading-relaxed text-muted-foreground"
                      >
                        <span className="mt-1.5 size-1 shrink-0 rounded-full bg-muted-foreground/50" />
                        {bullet}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </CardContent>
          </Card>

          <div className="grid gap-4 sm:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Projects</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {candidate.projects.map((project) => (
                  <div key={project.name}>
                    <p className="text-sm font-medium">{project.name}</p>
                    <p className="text-xs text-muted-foreground">{project.tech}</p>
                    <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                      {project.summary}
                    </p>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <GraduationCap className="size-4 text-primary" />
                  Education
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {candidate.education.map((item) => (
                  <div key={item.school}>
                    <p className="text-sm font-medium">{item.school}</p>
                    <p className="text-xs text-muted-foreground">
                      {item.degree} · {item.period}
                    </p>
                  </div>
                ))}
                <div className="border-t border-border pt-3">
                  <p className="text-[10px] tracking-[0.14em] text-muted-foreground">
                    CERTIFICATIONS
                  </p>
                  <ul className="mt-1.5 space-y-1">
                    {candidate.certifications.map((item) => (
                      <li key={item} className="text-[11px] text-muted-foreground">
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            {[
              {
                label: "Tailored",
                value: formatNumber(stats.tailoredResumes),
                hint: `${stats.tailoredRate}% of sends`,
              },
              {
                label: "Base resume",
                value: formatNumber(stats.totalApplications - stats.tailoredResumes),
                hint: "Sent as-is",
              },
              {
                label: "Matched skills",
                value: "5",
                hint: "Avg per role",
              },
            ].map((item) => (
              <Card key={item.label} className="relative overflow-hidden">
                <span className="absolute inset-x-0 top-0 h-[2px] bg-primary/60" />
                <CardContent className="p-4">
                  <p className="text-[10px] tracking-[0.1em] text-muted-foreground">
                    {item.label}
                  </p>
                  <p className="mt-1.5 font-display text-[26px] leading-none">
                    {item.value}
                  </p>
                  <p className="mt-1 text-[11px] text-muted-foreground">{item.hint}</p>
                </CardContent>
              </Card>
            ))}
          </div>

          <Card>
            <CardHeader className="flex-row items-start justify-between pb-2">
              <div>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Sparkles className="size-4 text-primary" />
                  Latest tailored resume
                </CardTitle>
                <CardDescription>
                  Generated for {tailored[0]?.company} — the exact DOCX that was attached.
                </CardDescription>
              </div>
              <Badge variant="secondary">AI</Badge>
            </CardHeader>
            <CardContent className="pt-1">
              {tailored[0] ? (
                <ResumePaper
                  summary={tailored[0].tailoredSummary}
                  matchedSkills={tailored[0].matchedSkills}
                  tailoredFor={{
                    company: tailored[0].company,
                    role: tailored[0].jobTitle,
                  }}
                />
              ) : null}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex-row items-start justify-between pb-2">
              <div>
                <CardTitle className="text-base">Recent tailored resumes</CardTitle>
                <CardDescription>Each one matches a sent application.</CardDescription>
              </div>
              <Button asChild variant="ghost" size="sm">
                <Link href="/dashboard/applications">
                  View all
                  <ArrowRight />
                </Link>
              </Button>
            </CardHeader>
            <CardContent className="px-0 pb-0">
              <div className="border-t border-border/70">
                {tailored.map((app) => (
                  <Link
                    key={app.id}
                    href="/dashboard/applications"
                    className="ledger-row flex items-center gap-3 px-5 py-2.5 transition-colors hover:bg-muted/40 sm:px-6"
                  >
                    <CompanyMark
                      name={app.company}
                      color={app.companyColor}
                      className="size-7"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-medium">
                        {app.jobTitle} · {app.company}
                      </p>
                      <p className="truncate text-[11px] text-muted-foreground">
                        {app.matchedSkills.slice(0, 3).join(" · ")}
                      </p>
                    </div>
                    <span className="shrink-0 text-[10px] text-muted-foreground">
                      {timeAgo(app.sentAt)}
                    </span>
                  </Link>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}
