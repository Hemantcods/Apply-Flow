import type { Metadata } from "next";
import {
  ArrowRight,
  BriefcaseBusiness,
  Download,
  FileUp,
  Globe,
  GraduationCap,
  Link2,
  Mail,
  MapPin,
  Phone,
  Sparkles,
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
import {
  getCandidate,
  getCandidateStats,
  getTailoredResumes,
} from "@/lib/data";
import { downloadUrl } from "@/lib/api/paths";
import { formatNumber, initials, timeAgo } from "@/lib/format";

export const metadata: Metadata = {
  title: "Resume",
};

export default async function CandidatePage() {
  const [candidate, stats, tailored] = await Promise.all([
    getCandidate(),
    getCandidateStats(),
    getTailoredResumes(5),
  ]);

  if (!candidate) {
    return (
      <>
        <PageHeader
          eyebrow="Profile"
          title="Resume"
          description="Upload your base resume once. ApplyFlow parses it and uses it as the starting point for every tailored resume."
          actions={<ResumeActions hasResume={false} />}
        />

        <Card>
          <CardContent className="flex flex-col items-center justify-center px-6 py-20 text-center">
            <span className="flex size-12 items-center justify-center border border-border bg-muted/40 text-muted-foreground">
              <FileUp className="size-5" />
            </span>
            <p className="mt-4 text-sm font-medium">No resume uploaded yet</p>
            <p className="mt-1 max-w-sm text-sm text-muted-foreground">
              Add a <span className="font-mono text-foreground">.docx</span>{" "}
              resume and ApplyFlow will extract your profile, skills, and
              experience automatically.
            </p>
            <div className="mt-5">
              <ResumeActions hasResume={false} />
            </div>
          </CardContent>
        </Card>
      </>
    );
  }

  const latest = tailored[0];

  return (
    <>
      <PageHeader
        eyebrow="Profile"
        title="Resume"
        description="The master profile ApplyFlow uses as the base for every tailored resume, plus the exact document it generated most recently."
        actions={<ResumeActions hasResume={stats.base > 0} />}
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
                  {candidate.headline ? (
                    <p className="mt-1.5 text-[13px] text-muted-foreground">
                      {candidate.headline}
                    </p>
                  ) : null}
                  <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
                    {candidate.email ? (
                      <span className="flex items-center gap-1">
                        <Mail className="size-3.5" />
                        {candidate.email}
                      </span>
                    ) : null}
                    {candidate.phone ? (
                      <span className="flex items-center gap-1">
                        <Phone className="size-3.5" />
                        {candidate.phone}
                      </span>
                    ) : null}
                    {candidate.location ? (
                      <span className="flex items-center gap-1">
                        <MapPin className="size-3.5" />
                        {candidate.location}
                      </span>
                    ) : null}
                  </div>
                </div>
                <div className="flex gap-2">
                  {candidate.linkedin ? (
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
                  ) : null}
                  {candidate.website ? (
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
                  ) : null}
                </div>
              </div>

              {candidate.summary ? (
                <div className="mt-5 border border-border bg-muted/30 p-4">
                  <p className="text-[10px] tracking-[0.14em] text-muted-foreground">
                    SUMMARY
                  </p>
                  <p className="mt-2 text-[13px] leading-relaxed">
                    {candidate.summary}
                  </p>
                </div>
              ) : null}

              {candidate.skills.length ? (
                <div className="mt-5 space-y-3">
                  <p className="text-[10px] tracking-[0.14em] text-muted-foreground">
                    SKILLS
                  </p>
                  {candidate.skills.map((group) => (
                    <div
                      key={group.category}
                      className="flex flex-wrap items-center gap-1.5"
                    >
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
              ) : null}
            </CardContent>
          </Card>

          {candidate.experience.length ? (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <BriefcaseBusiness className="size-4 text-primary" />
                  Experience
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-5">
                {candidate.experience.map((job, index) => (
                  <div
                    key={`${job.company}-${index}`}
                    className="relative border-l border-border pl-4"
                  >
                    <span className="absolute -left-[4px] top-1.5 size-2 border border-card bg-primary" />
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <p className="text-[13px] font-medium">
                        {job.role} ·{" "}
                        <span className="text-muted-foreground">
                          {job.company}
                        </span>
                      </p>
                      <span className="font-mono text-[10px] text-muted-foreground">
                        {job.period}
                      </span>
                    </div>
                    {job.location ? (
                      <p className="text-[11px] text-muted-foreground">
                        {job.location}
                      </p>
                    ) : null}
                    {job.bullets.length ? (
                      <ul className="mt-2 space-y-1">
                        {job.bullets.map((bullet, bulletIndex) => (
                          <li
                            key={`${bullet}-${bulletIndex}`}
                            className="flex gap-2 text-[12px] leading-relaxed text-muted-foreground"
                          >
                            <span className="mt-1.5 size-1 shrink-0 rounded-full bg-muted-foreground/50" />
                            {bullet}
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </div>
                ))}
              </CardContent>
            </Card>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Projects</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {candidate.projects.length === 0 ? (
                  <p className="text-xs text-muted-foreground">
                    No projects parsed from this resume.
                  </p>
                ) : (
                  candidate.projects.map((project, index) => (
                    <div key={`${project.name}-${index}`}>
                      <p className="text-sm font-medium">{project.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {project.tech}
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                        {project.summary}
                      </p>
                    </div>
                  ))
                )}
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
                {candidate.education.map((item, index) => (
                  <div key={`${item.school}-${index}`}>
                    <p className="text-sm font-medium">{item.school}</p>
                    <p className="text-xs text-muted-foreground">
                      {item.degree} · {item.period}
                    </p>
                  </div>
                ))}
                {candidate.certifications.length ? (
                  <div className="border-t border-border pt-3">
                    <p className="text-[10px] tracking-[0.14em] text-muted-foreground">
                      CERTIFICATIONS
                    </p>
                    <ul className="mt-1.5 space-y-1">
                      {candidate.certifications.map((item, index) => (
                        <li
                          key={`${item}-${index}`}
                          className="text-[11px] text-muted-foreground"
                        >
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </CardContent>
            </Card>
          </div>
        </div>

        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            {[
              {
                label: "Tailored",
                value: formatNumber(stats.tailored),
                hint: "Generated resumes",
              },
              {
                label: "Base resume",
                value: formatNumber(stats.base),
                hint: stats.base > 0 ? "Ready to tailor" : "Upload one",
              },
              {
                label: "Matched skills",
                value: formatNumber(stats.avgMatchedSkills),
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
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    {item.hint}
                  </p>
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
                  {latest
                    ? `Generated for ${latest.company} — the exact DOCX that was attached.`
                    : "Tailored resumes appear here once you apply to a job."}
                </CardDescription>
              </div>
              <Badge variant="secondary">AI</Badge>
            </CardHeader>
            <CardContent className="pt-1">
              {latest ? (
                <ResumePaper
                  candidate={candidate}
                  summary={latest.summary}
                  matchedSkills={latest.matchedSkills}
                  tailoredFor={{
                    company: latest.company,
                    role: latest.jobTitle,
                  }}
                />
              ) : (
                <p className="py-8 text-center text-[12px] text-muted-foreground">
                  Apply to a job to generate the first tailored resume.
                </p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex-row items-start justify-between pb-2">
              <div>
                <CardTitle className="text-base">
                  Recent tailored resumes
                </CardTitle>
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
                {tailored.length === 0 ? (
                  <p className="px-6 py-8 text-center text-[12px] text-muted-foreground">
                    No tailored resumes yet.
                  </p>
                ) : (
                  tailored.map((resume) => (
                    <div
                      key={resume.id}
                      className="ledger-row flex items-center gap-3 px-5 py-2.5 sm:px-6"
                    >
                      <CompanyMark
                        name={resume.company}
                        className="size-7"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13px] font-medium">
                          {resume.jobTitle} · {resume.company}
                        </p>
                        <p className="truncate text-[11px] text-muted-foreground">
                          {resume.matchedSkills.slice(0, 3).join(" · ") ||
                            resume.fileName}
                        </p>
                      </div>
                      <a
                        href={downloadUrl(
                          `/candidate/resumes/tailored/${resume.id}/download`,
                        )}
                        className="shrink-0 text-muted-foreground transition-colors hover:text-foreground"
                        aria-label={`Download ${resume.fileName}`}
                      >
                        <Download className="size-3.5" />
                      </a>
                      <span className="w-16 shrink-0 text-right text-[10px] text-muted-foreground">
                        {timeAgo(resume.createdAt)}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}
