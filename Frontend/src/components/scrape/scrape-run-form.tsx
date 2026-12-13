"use client";

import {
  CheckCircle2,
  Loader2,
  Play,
  Radar,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Select } from "@/components/ui/select";
import { getJson, newIdempotencyKey, postJson } from "@/lib/api/client";
import { cn } from "@/lib/utils";
import type { ScrapeJobApi, ScrapeJobStatus } from "@/types";

const TERMINAL: ScrapeJobStatus[] = ["completed", "failed", "cancelled"];

const PHASE_LABEL: Record<ScrapeJobStatus, string> = {
  queued: "Queued",
  scraping: "Reading the last 24 hours of posts",
  filtering: "Filtering posts with recruiter emails",
  ready_for_review: "Ready for review",
  extracting: "Extracting structured jobs with AI",
  completed: "Scrape complete",
  failed: "Scrape failed",
  cancelled: "Scrape cancelled",
};

const POLL_MS = 2000;

export function ScrapeRunForm() {
  const router = useRouter();
  const [query, setQuery] = useState("react typescript remote");
  const [postedWithin, setPostedWithin] = useState("24");
  const [maxPosts, setMaxPosts] = useState("25");
  const [requireEmail, setRequireEmail] = useState(true);
  const [autoProcess, setAutoProcess] = useState(true);

  const [job, setJob] = useState<ScrapeJobApi | null>(null);
  const [starting, setStarting] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  const running = job !== null && !TERMINAL.includes(job.status);
  const done = job?.status === "completed";
  const failed = job?.status === "failed" || job?.status === "cancelled";

  useEffect(() => {
    if (!job || TERMINAL.includes(job.status)) return;
    let disposed = false;

    const timer = setInterval(async () => {
      try {
        const next = await getJson<ScrapeJobApi>(`/scrape-jobs/${job.id}`);
        if (disposed) return;
        setJob(next);

        if (TERMINAL.includes(next.status)) {
          if (next.status === "completed") {
            toast.success("Scrape completed", {
              description: `${next.counts.found} posts scanned · ${next.counts.kept} kept · ${next.counts.jobsCreated} jobs extracted.`,
            });
          } else if (next.status === "failed") {
            toast.error("Scrape failed", {
              description: next.error || "Check the backend logs for details.",
            });
          }
          router.refresh();
        }
      } catch (error) {
        if (disposed) return;
        toast.error("Lost track of the scrape", {
          description:
            error instanceof Error ? error.message : "Unexpected error.",
        });
      }
    }, POLL_MS);

    return () => {
      disposed = true;
      clearInterval(timer);
    };
  }, [job, router]);

  async function start(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!query.trim()) {
      toast.error("Enter a search query first");
      return;
    }

    setStarting(true);
    try {
      const created = await postJson<ScrapeJobApi>(
        "/scrape-jobs",
        {
          query: query.trim(),
          maxPosts: Number(maxPosts),
          postedWithinHours: Number(postedWithin),
          requireEmail,
          autoProcess,
        },
        { "Idempotency-Key": newIdempotencyKey() },
      );
      setJob(created);
      toast.info("Scrape queued", {
        description: "A browser is opening on the server. This takes a minute or two.",
      });
    } catch (error) {
      toast.error("Could not start the scrape", {
        description:
          error instanceof Error ? error.message : "Unexpected error.",
      });
    } finally {
      setStarting(false);
    }
  }

  async function cancel() {
    if (!job) return;
    setCancelling(true);
    try {
      const next = await postJson<ScrapeJobApi>(
        `/scrape-jobs/${job.id}/cancel`,
      );
      setJob(next);
      toast.info("Scrape cancelled");
      router.refresh();
    } catch (error) {
      toast.error("Could not cancel", {
        description:
          error instanceof Error ? error.message : "Unexpected error.",
      });
    } finally {
      setCancelling(false);
    }
  }

  const busy = running || starting;
  const progress = job?.progress ?? 0;
  const phase = job ? PHASE_LABEL[job.status] : "Queued";

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-base">Start a new scrape</CardTitle>
            <CardDescription>
              ApplyFlow opens a browser on the server and reads recent LinkedIn
              posts.
            </CardDescription>
          </div>
          <span className="flex size-9 items-center justify-center border border-primary/25 bg-primary/[0.07] text-primary">
            <Radar className="size-4" />
          </span>
        </div>
      </CardHeader>
      <CardContent>
        <form onSubmit={start} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="query">Search query</Label>
            <Input
              id="query"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="e.g. react typescript remote"
              disabled={busy}
            />
            <p className="text-xs text-muted-foreground">
              Searches LinkedIn content — hiring posts, not the jobs board.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="posted">Posted within</Label>
              <Select
                id="posted"
                value={postedWithin}
                onChange={(event) => setPostedWithin(event.target.value)}
                disabled={busy}
              >
                <option value="1">Last hour</option>
                <option value="24">Last 24 hours</option>
                <option value="168">Last 7 days</option>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="max">Max posts</Label>
              <Select
                id="max"
                value={maxPosts}
                onChange={(event) => setMaxPosts(event.target.value)}
                disabled={busy}
              >
                <option value="10">10 posts</option>
                <option value="25">25 posts</option>
                <option value="50">50 posts</option>
                <option value="100">100 posts</option>
              </Select>
            </div>
          </div>

          <div className="space-y-2 border border-border bg-muted/30 p-3">
            <label className="flex cursor-pointer items-start gap-3">
              <input
                type="checkbox"
                checked={requireEmail}
                onChange={(event) => setRequireEmail(event.target.checked)}
                disabled={busy}
                className="mt-0.5 size-4 accent-[var(--primary)]"
              />
              <span>
                <span className="block text-sm font-medium">
                  Require a recruiter email
                </span>
                <span className="block text-xs text-muted-foreground">
                  Skip posts without a contactable address.
                </span>
              </span>
            </label>
            <label className="flex cursor-pointer items-start gap-3">
              <input
                type="checkbox"
                checked={autoProcess}
                onChange={(event) => setAutoProcess(event.target.checked)}
                disabled={busy}
                className="mt-0.5 size-4 accent-[var(--primary)]"
              />
              <span>
                <span className="block text-sm font-medium">
                  Extract jobs automatically
                </span>
                <span className="block text-xs text-muted-foreground">
                  Run AI extraction as soon as the scrape finishes.
                </span>
              </span>
            </label>
          </div>

          {job ? (
            <div className="border border-border p-4">
              <div className="flex items-center justify-between text-[13px]">
                <span className="flex items-center gap-2 font-medium">
                  {running ? (
                    <Loader2 className="size-4 animate-spin text-primary" />
                  ) : done ? (
                    <CheckCircle2 className="size-4 text-success" />
                  ) : (
                    <X className="size-4 text-destructive" />
                  )}
                  {phase}
                </span>
                <span className="tabular-nums text-muted-foreground">
                  {Math.round(progress)}%
                </span>
              </div>
              <Progress value={progress} className="mt-2" />
              <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                {[
                  { label: "Posts found", value: job.counts.found },
                  { label: "Kept", value: job.counts.kept },
                  { label: "Jobs", value: job.counts.jobsCreated },
                ].map((item) => (
                  <div key={item.label} className="bg-muted/50 p-2">
                    <p className="font-display text-[20px] leading-none tabular-nums">
                      {item.value}
                    </p>
                    <p className="mt-1 text-[11px] text-muted-foreground">
                      {item.label}
                    </p>
                  </div>
                ))}
              </div>

              {failed && job.error ? (
                <p className="mt-3 border border-destructive/30 bg-destructive/[0.06] px-3 py-2 text-[11px] text-destructive">
                  {job.error}
                </p>
              ) : null}

              {running ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="mt-3"
                  onClick={cancel}
                  disabled={cancelling}
                >
                  <X />
                  {cancelling ? "Cancelling…" : "Cancel scrape"}
                </Button>
              ) : (
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  {done ? (
                    <Badge variant="success">
                      <Sparkles className="size-3" />
                      {job.counts.jobsCreated} jobs ready to review
                    </Badge>
                  ) : null}
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setJob(null)}
                  >
                    Run another
                  </Button>
                </div>
              )}
            </div>
          ) : null}

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <Button
              type="submit"
              disabled={busy}
              className={cn(busy && "opacity-70")}
            >
              <Play />
              {starting ? "Starting…" : running ? "Scraping…" : "Start scrape"}
            </Button>
            <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <ShieldCheck className="size-3.5 text-success" />
              Nothing is emailed until you review and approve a batch.
            </p>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
