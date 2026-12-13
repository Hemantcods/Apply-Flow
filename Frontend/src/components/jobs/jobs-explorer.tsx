"use client";

import {
  ArrowUpRight,
  BriefcaseBusiness,
  Mail,
  MapPin,
  Search,
  Send,
  Sparkles,
  X,
} from "lucide-react";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { CompanyMark } from "@/components/brand/company-mark";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { jobStatusMeta } from "@/lib/constants";
import { getJson, newIdempotencyKey, postJson } from "@/lib/api/client";
import { formatDate, timeAgo } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { ApplicationBatch, Job } from "@/types";

const TERMINAL_BATCH: ApplicationBatch["status"][] = [
  "completed",
  "failed",
  "cancelled",
];

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function waitForBatch(id: string): Promise<ApplicationBatch> {
  for (let attempt = 0; attempt < 80; attempt++) {
    const batch = await getJson<ApplicationBatch>(`/application-batches/${id}`);
    if (TERMINAL_BATCH.includes(batch.status)) return batch;
    await sleep(1500);
  }
  throw new Error("The batch is taking longer than expected. Check Applications.");
}

export function JobsExplorer({
  data,
  initialQuery = "",
}: {
  data: Job[];
  initialQuery?: string;
}) {
  const [query, setQuery] = useState(initialQuery);
  const [company, setCompany] = useState("all");
  const [type, setType] = useState("all");
  const [sort, setSort] = useState<"newest" | "oldest">("newest");
  const [selected, setSelected] = useState<Job | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const router = useRouter();

  const companies = useMemo(
    () => Array.from(new Set(data.map((job) => job.company))).sort(),
    [data],
  );
  const types = useMemo(
    () => Array.from(new Set(data.map((job) => job.employmentType))).sort(),
    [data],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return data
      .filter((job) => {
        if (company !== "all" && job.company !== company) return false;
        if (type !== "all" && job.employmentType !== type) return false;
        if (!q) return true;
        return (
          job.title.toLowerCase().includes(q) ||
          job.company.toLowerCase().includes(q) ||
          job.recruiterName.toLowerCase().includes(q) ||
          job.recruiterEmail.toLowerCase().includes(q) ||
          job.skills.some((skill) => skill.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => {
        const diff = +new Date(a.postedAt) - +new Date(b.postedAt);
        return sort === "newest" ? -diff : diff;
      });
  }, [data, query, company, type, sort]);

  const hasFilters = query !== "" || company !== "all" || type !== "all";

  function reset() {
    setQuery("");
    setCompany("all");
    setType("all");
    setSort("newest");
  }

  async function apply(job: Job) {
    if (pendingId) return;
    setPendingId(job.id);
    try {
      const batch = await postJson<ApplicationBatch>(
        "/application-batches",
        {
          jobIds: [job.id],
          options: { tailorResume: true, skipExisting: true },
        },
        { "Idempotency-Key": newIdempotencyKey() },
      );
      const finished = await waitForBatch(batch.id);

      if (finished.status === "failed" || finished.status === "cancelled") {
        toast.error("Application did not send", {
          description:
            finished.error ||
            "The batch stopped before anything was sent. Check Applications.",
        });
      } else if (finished.mode === "dry_run") {
        toast.success("Dry run complete", {
          description: `${job.company} · ${job.title} — nothing was sent. Review it in Applications.`,
        });
      } else {
        toast.success("Application sent", {
          description: `${job.company} · ${job.title}`,
        });
        router.refresh();
      }
    } catch (error) {
      toast.error("Could not apply", {
        description:
          error instanceof Error ? error.message : "Unexpected error.",
      });
    } finally {
      setPendingId(null);
    }
  }

  return (
    <>
      <div className="rounded-[2px] border border-border bg-card">
        <div className="flex flex-col gap-3 border-b border-border p-4 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search title, company, skill, or recruiter…"
              className="pl-9"
              aria-label="Search jobs"
            />
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            <Select
              value={company}
              onChange={(event) => setCompany(event.target.value)}
              aria-label="Filter by company"
            >
              <option value="all">All companies</option>
              {companies.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </Select>
            <Select
              value={type}
              onChange={(event) => setType(event.target.value)}
              aria-label="Filter by employment type"
            >
              <option value="all">All types</option>
              {types.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </Select>
            <Select
              value={sort}
              onChange={(event) => setSort(event.target.value as typeof sort)}
              aria-label="Sort jobs"
              className="col-span-2 sm:col-span-1"
            >
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
            </Select>
          </div>
          {hasFilters ? (
            <Button variant="ghost" size="sm" onClick={reset} className="shrink-0">
              <X />
              Clear
            </Button>
          ) : null}
        </div>

        <div className="flex items-center justify-between border-b border-border/70 bg-muted/25 px-5 py-2.5 text-[11px] text-muted-foreground">
          <span>
            <span className="font-medium text-foreground">{filtered.length}</span> jobs
            · {filtered.filter((job) => job.recruiterEmail).length} with a recruiter
            email
          </span>
          <span className="hidden items-center gap-1 sm:flex">
            <Sparkles className="size-3.5 text-primary" />
            Extracted by AI
          </span>
        </div>

        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>Role</TableHead>
              <TableHead className="hidden lg:table-cell">Recruiter</TableHead>
              <TableHead className="hidden md:table-cell">Location</TableHead>
              <TableHead className="hidden xl:table-cell">Skills</TableHead>
              <TableHead className="hidden sm:table-cell">Posted</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="w-24" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.map((job) => (
              <TableRow
                key={job.id}
                tabIndex={0}
                className="cursor-pointer"
                onClick={() => setSelected(job)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    setSelected(job);
                  }
                }}
              >
                <TableCell>
                  <div className="flex items-center gap-3">
                    <CompanyMark name={job.company} color={job.companyColor} />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{job.title}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {job.company} · {job.salary}
                      </p>
                    </div>
                  </div>
                </TableCell>

                <TableCell className="hidden lg:table-cell">
                  <p className="text-sm">{job.recruiterName}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {job.recruiterEmail}
                  </p>
                </TableCell>

                <TableCell className="hidden md:table-cell">
                  <p className="flex items-center gap-1 text-sm">
                    <MapPin className="size-3 text-muted-foreground" />
                    {job.location}
                  </p>
                  <p className="text-xs text-muted-foreground">{job.employmentType}</p>
                </TableCell>

                <TableCell className="hidden xl:table-cell">
                  <div className="flex flex-wrap gap-1">
                    {job.skills.slice(0, 3).map((skill) => (
                      <span
                        key={skill}
                        className="rounded-[1px] border border-border/70 bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground"
                      >
                        {skill}
                      </span>
                    ))}
                    {job.skills.length > 3 ? (
                      <span className="rounded-[1px] border border-border/70 bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">
                        +{job.skills.length - 3}
                      </span>
                    ) : null}
                  </div>
                </TableCell>

                <TableCell className="hidden sm:table-cell">
                  <p className="text-sm">{timeAgo(job.postedAt)}</p>
                  <p className="text-xs text-muted-foreground">
                    {formatDate(job.postedAt)}
                  </p>
                </TableCell>

                <TableCell>
                  <span
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-[2px] border px-1.5 py-0.5 text-[11px] font-medium",
                      jobStatusMeta[job.status].className,
                    )}
                  >
                    <span
                      className={cn("size-1.5", jobStatusMeta[job.status].dot)}
                    />
                    {jobStatusMeta[job.status].label}
                  </span>
                </TableCell>

                <TableCell>
                  <Button
                    size="sm"
                    variant={job.status === "applied" ? "outline" : "default"}
                    disabled={pendingId !== null}
                    onClick={(event) => {
                      event.stopPropagation();
                      apply(job);
                    }}
                  >
                    {pendingId === job.id
                      ? "Applying…"
                      : job.status === "applied"
                        ? "Applied"
                        : "Apply"}
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>

        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 px-6 py-16 text-center">
            <span className="flex size-11 items-center justify-center border border-border bg-muted text-muted-foreground">
              <BriefcaseBusiness className="size-5" />
            </span>
            <div>
              <p className="text-sm font-medium">No jobs match these filters</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Try a different search or run a new scrape.
              </p>
            </div>
            <Button variant="outline" size="sm" onClick={reset}>
              Clear filters
            </Button>
          </div>
        ) : null}
      </div>

      {selected ? (
        <Dialog open onOpenChange={(open) => !open && setSelected(null)}>
          <DialogContent className="max-w-2xl">
            <DialogHeader className="pr-10">
              <div className="flex flex-wrap items-center gap-3">
                <CompanyMark
                  name={selected.company}
                  color={selected.companyColor}
                  className="size-10 text-[16px]"
                />
                <div className="min-w-0 flex-1">
                  <DialogTitle className="truncate">{selected.title}</DialogTitle>
                  <DialogDescription>
                    {selected.company} · {selected.location} · {selected.employmentType}
                  </DialogDescription>
                </div>
                <span
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-[2px] border px-1.5 py-0.5 text-[11px] font-medium",
                    jobStatusMeta[selected.status].className,
                  )}
                >
                  {jobStatusMeta[selected.status].label}
                </span>
              </div>
            </DialogHeader>

            <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="border border-border p-3">
                  <p className="text-[10px] tracking-[0.12em] text-muted-foreground">
                    SALARY
                  </p>
                  <p className="mt-0.5 text-[13px] font-medium">{selected.salary}</p>
                </div>
                <div className="border border-border p-3">
                  <p className="text-[10px] tracking-[0.12em] text-muted-foreground">
                    EXPERIENCE
                  </p>
                  <p className="mt-0.5 text-[13px] font-medium">
                    {selected.experience}
                  </p>
                </div>
                <div className="border border-border p-3">
                  <p className="text-[10px] tracking-[0.12em] text-muted-foreground">
                    POSTED
                  </p>
                  <p className="mt-0.5 text-[13px] font-medium">
                    {timeAgo(selected.postedAt)}
                  </p>
                </div>
              </div>

              <div>
                <p className="text-[10px] tracking-[0.14em] text-muted-foreground">
                  RECRUITER
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-3 border border-border p-3">
                  <span className="flex size-8 items-center justify-center border border-border bg-background text-[11px] font-semibold text-primary">
                    {selected.recruiterName
                      .split(" ")
                      .map((part) => part[0])
                      .join("")}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] font-medium">{selected.recruiterName}</p>
                    <p className="truncate text-[11px] text-muted-foreground">
                      {selected.recruiterEmail}
                    </p>
                  </div>
                  <Button variant="outline" size="sm" asChild>
                    <a href={`mailto:${selected.recruiterEmail}`}>
                      <Mail />
                      Email
                    </a>
                  </Button>
                </div>
              </div>

              <div>
                <p className="text-[10px] tracking-[0.14em] text-muted-foreground">
                  SKILLS
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {selected.skills.map((skill) => (
                    <Badge key={skill} variant="secondary">
                      {skill}
                    </Badge>
                  ))}
                </div>
              </div>

              <Separator />

              <a
                href={selected.sourceUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-[13px] font-medium text-primary hover:underline"
              >
                Open the source LinkedIn post
                <ArrowUpRight className="size-3.5" />
              </a>
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => setSelected(null)}>
                Close
              </Button>
              <Button onClick={() => apply(selected)} disabled={pendingId !== null}>
                <Send />
                {pendingId === selected.id
                  ? "Applying…"
                  : "Apply with tailored resume"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      ) : null}
    </>
  );
}
