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
import { cn } from "@/lib/utils";

const PHASES = [
  { at: 0, label: "Opening LinkedIn session" },
  { at: 25, label: "Scrolling last 24 hours of posts" },
  { at: 55, label: "Filtering posts with recruiter emails" },
  { at: 75, label: "Extracting structured jobs with AI" },
  { at: 95, label: "Saving jobs to your pipeline" },
];

export function ScrapeRunForm() {
  const [query, setQuery] = useState("react typescript remote");
  const [postedWithin, setPostedWithin] = useState("24");
  const [maxPosts, setMaxPosts] = useState("25");
  const [requireEmail, setRequireEmail] = useState(true);
  const [autoProcess, setAutoProcess] = useState(true);

  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState(0);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      setProgress((value) => Math.min(100, value + 4));
    }, 220);
    return () => clearInterval(id);
  }, [running]);

  useEffect(() => {
    if (!running || progress < 100) return;
    setRunning(false);
    setDone(true);
    toast.success("Scrape completed", {
      description: "86 posts scanned · 24 kept · 21 jobs extracted (demo).",
    });
  }, [progress, running]);

  function start(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!query.trim()) {
      toast.error("Enter a search query first");
      return;
    }
    setProgress(0);
    setDone(false);
    setRunning(true);
  }

  function cancel() {
    setRunning(false);
    setProgress(0);
    toast.info("Scrape cancelled");
  }

  const activePhase =
    [...PHASES].reverse().find((phase) => progress >= phase.at) ?? PHASES[0];

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-base">Start a new scrape</CardTitle>
            <CardDescription>
              JobPilot opens a browser on the server and reads recent LinkedIn posts.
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
              disabled={running}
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
                disabled={running}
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
                disabled={running}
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
                disabled={running}
                className="mt-0.5 size-4 accent-[var(--primary)]"
              />
              <span>
                <span className="block text-sm font-medium">Require a recruiter email</span>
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
                disabled={running}
                className="mt-0.5 size-4 accent-[var(--primary)]"
              />
              <span>
                <span className="block text-sm font-medium">Extract jobs automatically</span>
                <span className="block text-xs text-muted-foreground">
                  Run AI extraction as soon as the scrape finishes.
                </span>
              </span>
            </label>
          </div>

          {running || done ? (
            <div className="border border-border p-4">
              <div className="flex items-center justify-between text-[13px]">
                <span className="flex items-center gap-2 font-medium">
                  {running ? (
                    <Loader2 className="size-4 animate-spin text-primary" />
                  ) : (
                    <CheckCircle2 className="size-4 text-success" />
                  )}
                  {done ? "Scrape complete" : activePhase.label}
                </span>
                <span className="tabular-nums text-muted-foreground">{progress}%</span>
              </div>
              <Progress value={progress} className="mt-2" />
              <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                {[
                  { label: "Posts found", value: done ? 86 : Math.round(progress * 0.86) },
                  { label: "Kept", value: done ? 24 : Math.round(progress * 0.24) },
                  { label: "Jobs", value: done ? 21 : Math.round(progress * 0.21) },
                ].map((item) => (
                  <div key={item.label} className="bg-muted/50 p-2">
                    <p className="font-display text-[20px] leading-none tabular-nums">
                      {item.value}
                    </p>
                    <p className="mt-1 text-[11px] text-muted-foreground">{item.label}</p>
                  </div>
                ))}
              </div>
              {done ? (
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <Badge variant="success">
                    <Sparkles className="size-3" />
                    21 jobs ready to review
                  </Badge>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setDone(false);
                      setProgress(0);
                    }}
                  >
                    Run another
                  </Button>
                </div>
              ) : (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="mt-3"
                  onClick={cancel}
                >
                  <X />
                  Cancel scrape
                </Button>
              )}
            </div>
          ) : null}

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <Button type="submit" disabled={running} className={cn(running && "opacity-70")}>
              <Play />
              {running ? "Scraping…" : "Start scrape"}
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
