"use client";

import {
  BrainCircuit,
  CheckCircle2,
  Database,
  Download,
  Link2,
  MailCheck,
  Moon,
  RotateCcw,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { ThemeToggle } from "@/components/layout/theme-toggle";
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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { candidate, systemStatus } from "@/data/mock";
import { timeAgo } from "@/lib/format";
import { cn } from "@/lib/utils";

function Switch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative h-5 w-9 shrink-0 rounded-[2px] border transition-colors",
        checked
          ? "border-primary bg-primary"
          : "border-border bg-muted-foreground/25",
      )}
    >
      <span
        className={cn(
          "absolute top-0.5 size-3.5 rounded-[1px] bg-white shadow transition-all",
          checked ? "left-[18px]" : "left-0.5",
        )}
      />
    </button>
  );
}

function CardIcon({ icon: Icon }: { icon: typeof Link2 }) {
  return (
    <span className="flex size-8 items-center justify-center border border-border bg-background text-primary">
      <Icon className="size-4" />
    </span>
  );
}

const fieldClass =
  "border border-border bg-muted/25 px-3 py-2.5 text-[12px] leading-relaxed";

export function SettingsView() {
  const [dryRun, setDryRun] = useState(true);
  const [caps, setCaps] = useState({ max: "10", daily: "25" });
  const [confirmOpen, setConfirmOpen] = useState(false);

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card>
        <CardHeader className="border-b border-border/70 pb-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <CardTitle>LinkedIn session</CardTitle>
              <CardDescription>
                Used to read recent hiring posts.
              </CardDescription>
            </div>
            <CardIcon icon={Link2} />
          </div>
        </CardHeader>
        <CardContent className="pt-4">
          <div className="flex items-center justify-between border border-border p-3">
            <div className="flex items-center gap-2.5">
              <span className="relative flex size-2">
                <span className="absolute inline-flex size-full animate-pulse-ring bg-success" />
                <span className="relative inline-flex size-2 bg-success" />
              </span>
              <div>
                <p className="text-[13px] font-medium">Connected</p>
                <p className="text-[11px] text-muted-foreground">
                  Checked {timeAgo(systemStatus.lastCheckedAt)}
                </p>
              </div>
            </div>
            <Badge variant="success">Healthy</Badge>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button
              variant="outline"
              onClick={() =>
                toast.success("Session is valid", {
                  description: "LinkedIn cookies are still active (demo check).",
                })
              }
            >
              <RotateCcw />
              Check now
            </Button>
            <Button
              variant="ghost"
              onClick={() =>
                toast.info("Headed login would open a browser", {
                  description: "Disabled in the demo workspace.",
                })
              }
            >
              Reconnect session
            </Button>
          </div>
          <p className="mt-4 text-[11px] leading-relaxed text-muted-foreground">
            The real backend stores Playwright session cookies in{" "}
            <code className="border border-border bg-muted px-1 py-0.5 font-mono text-[10px] text-foreground">
              Backend/state.json
            </code>
            . Treat that file like a password.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="border-b border-border/70 pb-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <CardTitle>Gmail sender</CardTitle>
              <CardDescription>
                Where all application emails are sent from.
              </CardDescription>
            </div>
            <CardIcon icon={MailCheck} />
          </div>
        </CardHeader>
        <CardContent className="pt-4">
          <div className="border border-border p-3">
            <p className="text-[10px] tracking-[0.12em] text-muted-foreground">
              SIGNED-IN SENDER
            </p>
            <p className="mt-1 font-mono text-[13px]">{candidate.email}</p>
          </div>
          <Button
            variant="outline"
            className="mt-4"
            onClick={() =>
              toast.success("Test email sent", {
                description: `A test message would be delivered to ${candidate.email}.`,
              })
            }
          >
            <MailCheck />
            Send test email
          </Button>
          <p className="mt-4 text-[11px] leading-relaxed text-muted-foreground">
            Live sending requires a Gmail app password configured on the backend.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="border-b border-border/70 pb-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <CardTitle>AI extraction</CardTitle>
              <CardDescription>
                Model used to parse posts and tailor resumes.
              </CardDescription>
            </div>
            <CardIcon icon={BrainCircuit} />
          </div>
        </CardHeader>
        <CardContent className="pt-4">
          <div className="grid gap-2 sm:grid-cols-2">
            <div className={fieldClass}>
              <p className="text-[10px] tracking-[0.12em] text-muted-foreground">
                PROVIDER
              </p>
              <p className="mt-1 text-[13px] font-medium">Groq</p>
            </div>
            <div className={fieldClass}>
              <p className="text-[10px] tracking-[0.12em] text-muted-foreground">
                MODEL
              </p>
              <p className="mt-1 font-mono text-[12px]">qwen/qwen3-32b</p>
            </div>
          </div>
          <Button
            variant="outline"
            className="mt-4"
            onClick={() =>
              toast.success("Extraction test passed", {
                description: "1.2s latency · structured JSON returned (demo).",
              })
            }
          >
            <CheckCircle2 />
            Run extraction test
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="border-b border-border/70 pb-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <CardTitle>Safety</CardTitle>
              <CardDescription>
                Caps that apply even if the UI is bypassed.
              </CardDescription>
            </div>
            <CardIcon icon={ShieldCheck} />
          </div>
        </CardHeader>
        <CardContent className="pt-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[13px] font-medium">Default to dry run</p>
              <p className="text-[11px] text-muted-foreground">
                Prepare emails without sending them.
              </p>
            </div>
            <Switch checked={dryRun} onChange={setDryRun} label="Default dry run" />
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="max-per-batch">Max per batch</Label>
              <Input
                id="max-per-batch"
                value={caps.max}
                onChange={(event) => setCaps({ ...caps, max: event.target.value })}
                inputMode="numeric"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="daily-cap">Daily send cap</Label>
              <Input
                id="daily-cap"
                value={caps.daily}
                onChange={(event) => setCaps({ ...caps, daily: event.target.value })}
                inputMode="numeric"
              />
            </div>
          </div>
          <Button
            className="mt-4"
            onClick={() =>
              toast.success("Safety settings saved", {
                description: `Dry run ${dryRun ? "on" : "off"} · max ${caps.max}/batch · cap ${caps.daily}/day (demo).`,
              })
            }
          >
            Save safety settings
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="border-b border-border/70 pb-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <CardTitle>Appearance</CardTitle>
              <CardDescription>Light, dark, or follow your system.</CardDescription>
            </div>
            <CardIcon icon={Moon} />
          </div>
        </CardHeader>
        <CardContent className="pt-4">
          <ThemeToggle />
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="border-b border-border/70 pb-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <CardTitle>Data</CardTitle>
              <CardDescription>Export or reset the demo workspace.</CardDescription>
            </div>
            <CardIcon icon={Database} />
          </div>
        </CardHeader>
        <CardContent className="pt-4">
          <Button
            variant="outline"
            onClick={() =>
              toast.success("Export started", {
                description: "applications.csv would download in the real app.",
              })
            }
          >
            <Download />
            Export applications (CSV)
          </Button>
          <div className="mt-4 border border-destructive/30 bg-destructive/[0.04] p-3">
            <p className="flex items-center gap-1.5 text-[13px] font-medium text-destructive">
              <Trash2 className="size-3.5" />
              Danger zone
            </p>
            <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
              Reset the demo workspace back to its seeded state. This cannot be
              undone.
            </p>
            <Button
              variant="destructive"
              size="sm"
              className="mt-3"
              onClick={() => setConfirmOpen(true)}
            >
              Reset demo data
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card className="lg:col-span-2">
        <CardHeader className="border-b border-border/70 pb-3">
          <CardTitle>About this demo</CardTitle>
          <CardDescription>
            JobPilot frontend · v0.1.0-demo · Next.js 16 · Tailwind CSS 4
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-0 pt-0 sm:grid-cols-3">
          {[
            { label: "Backend", value: "Not connected", hint: "All data is local" },
            {
              label: "Data source",
              value: "Deterministic mocks",
              hint: "128 applications",
            },
            { label: "Session", value: "Demo cookie", hint: "Single user" },
          ].map((item, index) => (
            <div
              key={item.label}
              className={cn(
                "px-0 py-4 sm:px-4",
                index > 0 && "border-t border-border sm:border-l sm:border-t-0",
                index === 0 && "sm:pl-0",
              )}
            >
              <p className="text-[10px] tracking-[0.12em] text-muted-foreground">
                {item.label.toUpperCase()}
              </p>
              <p className="mt-1 text-[13px] font-medium">{item.value}</p>
              <p className="text-[11px] text-muted-foreground">{item.hint}</p>
            </div>
          ))}
        </CardContent>
      </Card>

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Reset demo data?</DialogTitle>
            <DialogDescription>
              This would delete the seeded applications, jobs, and scrape runs and
              restore the original demo state.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                setConfirmOpen(false);
                toast.success("Demo data reset", {
                  description: "Seeded state restored (demo).",
                });
              }}
            >
              Yes, reset data
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
