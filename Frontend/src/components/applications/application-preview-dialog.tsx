"use client";

import { ArrowUpRight, CheckCircle2, Download, Mail, RefreshCw, Sparkles } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { StatusBadge } from "@/components/applications/status-badge";
import { CompanyMark } from "@/components/brand/company-mark";
import { ResumePaper } from "@/components/resume/resume-paper";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { postJson } from "@/lib/api/client";
import { downloadUrl } from "@/lib/api/paths";
import { formatDateTime, timeAgo } from "@/lib/format";
import type { Application, Candidate } from "@/types";

export function ApplicationPreviewDialog({
  application,
  candidate,
  onClose,
}: {
  application: Application;
  candidate: Candidate;
  onClose: () => void;
}) {
  const router = useRouter();
  const [resending, setResending] = useState(false);

  async function resend() {
    setResending(true);
    try {
      await postJson(`/applications/${application.id}/resend`);
      toast.success("Email re-queued", {
        description: `A follow-up to ${application.recruiterEmail} is on its way.`,
      });
      router.refresh();
    } catch (error) {
      toast.error("Could not resend", {
        description:
          error instanceof Error ? error.message : "Unexpected error.",
      });
    } finally {
      setResending(false);
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-4xl">
        <DialogHeader className="pr-10">
          <div className="flex flex-wrap items-center gap-3">
            <CompanyMark
              name={application.company}
              color={application.companyColor}
              className="size-10 text-[16px]"
            />
            <div className="min-w-0 flex-1">
              <DialogTitle className="truncate">{application.jobTitle}</DialogTitle>
              <DialogDescription>
                {application.company} — {application.location} —{" "}
                {application.employmentType}
              </DialogDescription>
            </div>
            <StatusBadge status={application.status} />
          </div>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          <div className="grid gap-3 border border-border bg-muted/25 p-4 text-[11px] sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <p className="text-muted-foreground">Recruiter</p>
              <p className="mt-0.5 truncate font-medium">{application.recruiterName}</p>
              <p className="truncate text-muted-foreground">
                {application.recruiterEmail}
              </p>
            </div>
            <div>
              <p className="text-muted-foreground">Sent</p>
              <p className="mt-0.5 font-medium">
                {formatDateTime(application.sentAt)}
              </p>
              <p className="text-muted-foreground">{timeAgo(application.sentAt)}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Resume</p>
              <p className="mt-0.5 flex items-center gap-1 font-medium">
                {application.tailored ? (
                  <>
                    <Sparkles className="size-3.5 text-primary" />
                    Tailored for this role
                  </>
                ) : (
                  "Base resume"
                )}
              </p>
              <p className="text-muted-foreground">
                {application.matchedSkills.length} matched skills
              </p>
            </div>
            <div>
              <p className="text-muted-foreground">Reply</p>
              <p className="mt-0.5 flex items-center gap-1 font-medium">
                {application.repliedAt ? (
                  <>
                    <CheckCircle2 className="size-3.5 text-success" />
                    {timeAgo(application.repliedAt)}
                  </>
                ) : (
                  "Awaiting response"
                )}
              </p>
              <p className="text-muted-foreground">{application.salary}</p>
            </div>
          </div>

          <Tabs defaultValue="email" className="mt-5">
            <TabsList>
              <TabsTrigger value="email">
                <Mail />
                Sent email
              </TabsTrigger>
              <TabsTrigger value="resume">
                <Sparkles />
                Tailored resume
              </TabsTrigger>
              <TabsTrigger value="details">Job details</TabsTrigger>
            </TabsList>

            <TabsContent value="email">
              <div className="overflow-hidden border border-border">
                <div className="airmail-edge h-[3px]" />
                <div className="grid gap-x-6 gap-y-2 bg-muted/35 p-4 text-[11px] sm:grid-cols-2">
                  <div className="flex gap-2">
                    <span className="w-16 shrink-0 text-muted-foreground">From</span>
                    <span className="truncate font-medium">
                      {candidate.name} &lt;{candidate.email}&gt;
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <span className="w-16 shrink-0 text-muted-foreground">To</span>
                    <span className="truncate font-medium">
                      {application.recruiterEmail}
                    </span>
                  </div>
                  <div className="flex gap-2 sm:col-span-2">
                    <span className="w-16 shrink-0 text-muted-foreground">
                      Subject
                    </span>
                    <span className="truncate font-medium">
                      {application.emailSubject}
                    </span>
                  </div>
                  <div className="flex gap-2 sm:col-span-2">
                    <span className="w-16 shrink-0 text-muted-foreground">
                      Attached
                    </span>
                    <span className="truncate font-medium">
                      {candidate.name.replaceAll(" ", "_")}_{application.company}
                      _Resume.docx
                    </span>
                  </div>
                </div>
                <Separator />
                <div className="whitespace-pre-line p-5 text-[13px] leading-relaxed text-foreground">
                  {application.emailBody}
                </div>
              </div>
              <p className="mt-3 flex items-center gap-1.5 text-[11px] text-muted-foreground">
                <CheckCircle2 className="size-3.5 text-success" />
                Sent by ApplyFlow on {formatDateTime(application.sentAt)}.
              </p>
            </TabsContent>

            <TabsContent value="resume">
              <ResumePaper
                candidate={candidate}
                summary={application.tailoredSummary}
                matchedSkills={application.matchedSkills}
                tailoredFor={{
                  company: application.company,
                  role: application.jobTitle,
                }}
              />
            </TabsContent>

            <TabsContent value="details">
              <div className="space-y-4">
                <div className="border border-border p-4">
                  <p className="text-[10px] tracking-[0.12em] text-muted-foreground">
                    ROLE SUMMARY
                  </p>
                  <p className="mt-2 text-[13px] leading-relaxed">
                    {application.jobSummary}
                  </p>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="border border-border p-4">
                    <p className="text-[10px] tracking-[0.12em] text-muted-foreground">
                      MATCHED SKILLS
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {application.matchedSkills.map((skill) => (
                        <Badge key={skill} variant="secondary">
                          {skill}
                        </Badge>
                      ))}
                    </div>
                  </div>
                  <div className="border border-border p-4">
                    <p className="text-[10px] tracking-[0.12em] text-muted-foreground">
                      ROLE DETAILS
                    </p>
                    <dl className="mt-2 space-y-1.5 text-[12px]">
                      <div className="flex justify-between gap-4">
                        <dt className="text-muted-foreground">Salary</dt>
                        <dd className="font-medium">{application.salary}</dd>
                      </div>
                      <div className="flex justify-between gap-4">
                        <dt className="text-muted-foreground">Type</dt>
                        <dd className="font-medium">{application.employmentType}</dd>
                      </div>
                      <div className="flex justify-between gap-4">
                        <dt className="text-muted-foreground">Location</dt>
                        <dd className="truncate font-medium">{application.location}</dd>
                      </div>
                    </dl>
                  </div>
                </div>

                <a
                  href={application.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-[13px] font-medium text-primary hover:underline"
                >
                  Open the source LinkedIn post
                  <ArrowUpRight className="size-3.5" />
                </a>
              </div>
            </TabsContent>
          </Tabs>
        </div>

        <DialogFooter>
          <span className="mr-auto hidden text-[11px] text-muted-foreground sm:block">
            Application ID {application.id}
          </span>
          <Button variant="outline" asChild>
            <a href={downloadUrl(`/applications/${application.id}/resume`)}>
              <Download />
              Download resume
            </a>
          </Button>
          <Button onClick={resend} disabled={resending}>
            <RefreshCw className={resending ? "animate-spin" : undefined} />
            {resending ? "Re-queuing…" : "Resend email"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
