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
import { useRouter } from "next/navigation";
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
import { getJson, patchJson, postJson } from "@/lib/api/client";
import { downloadUrl } from "@/lib/api/paths";
import { timeAgo } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { SystemSettings, SystemStatus } from "@/types";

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

interface SessionInfo {
  connected: boolean;
  expiresAt: string | null;
  lastCheckedAt: string;
}

interface LoginStatus {
  id: string;
  status: "queued" | "waiting" | "connected" | "failed";
  error?: string;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function SettingsView({
  settings,
  system,
  candidateEmail,
}: {
  settings: SystemSettings;
  system: SystemStatus;
  candidateEmail: string;
}) {
  const router = useRouter();

  const [session, setSession] = useState<SessionInfo>(settings.linkedinSession);
  const [checking, setChecking] = useState(false);
  const [connecting, setConnecting] = useState(false);

  const [testEmail, setTestEmail] = useState(
    candidateEmail || settings.senderEmail,
  );
  const [testingGmail, setTestingGmail] = useState(false);
  const [testingLlm, setTestingLlm] = useState(false);

  const [dryRun, setDryRun] = useState(settings.dryRunDefault);
  const [caps, setCaps] = useState({
    max: String(settings.maxApplications),
    daily: String(settings.dailyCap),
  });
  const [saving, setSaving] = useState(false);
  const [resetting, setResetting] = useState(false);

  const [confirmOpen, setConfirmOpen] = useState(false);

  async function checkSession() {
    setChecking(true);
    try {
      const result = await postJson<SessionInfo>(
        "/system/linkedin/session/check",
      );
      setSession(result);
      toast[result.connected ? "success" : "error"](
        result.connected ? "Session is valid" : "Session is not valid",
        {
          description: result.connected
            ? result.expiresAt
              ? `Expires ${new Date(result.expiresAt).toLocaleString()}`
              : "Cookies are active"
            : "Reconnect to read LinkedIn posts.",
        },
      );
      router.refresh();
    } catch (error) {
      toast.error("Could not check the session", {
        description:
          error instanceof Error ? error.message : "Unexpected error.",
      });
    } finally {
      setChecking(false);
    }
  }

  async function reconnect() {
    setConnecting(true);
    try {
      const started = await postJson<LoginStatus>("/system/linkedin/session/login");
      toast.info("Browser opened on the server", {
        description: "Sign in to LinkedIn there; this page will follow along.",
      });

      for (let attempt = 0; attempt < 100; attempt++) {
        await sleep(2000);
        const status = await getJson<LoginStatus>(
          `/system/linkedin/session/login/${started.id}`,
        );
        if (status.status === "connected") {
          toast.success("LinkedIn connected");
          setSession({
            connected: true,
            expiresAt: null,
            lastCheckedAt: new Date().toISOString(),
          });
          router.refresh();
          return;
        }
        if (status.status === "failed") {
          throw new Error(status.error || "LinkedIn login failed");
        }
      }
      toast.error("Timed out waiting for LinkedIn login");
    } catch (error) {
      toast.error("Could not reconnect", {
        description:
          error instanceof Error ? error.message : "Unexpected error.",
      });
    } finally {
      setConnecting(false);
    }
  }

  async function gmailTest() {
    if (!testEmail.trim()) {
      toast.error("Enter a recipient email first");
      return;
    }
    setTestingGmail(true);
    try {
      const result = await postJson<{ sent: boolean; messageId: string }>(
        "/system/gmail/test",
        { to: testEmail.trim() },
      );
      toast.success("Test email sent", {
        description: `Delivered to ${testEmail.trim()}${result.messageId ? ` · ${result.messageId}` : ""}`,
      });
    } catch (error) {
      toast.error("Gmail test failed", {
        description:
          error instanceof Error ? error.message : "Unexpected error.",
      });
    } finally {
      setTestingGmail(false);
    }
  }

  async function llmTest() {
    setTestingLlm(true);
    try {
      const result = await postJson<{
        ok: boolean;
        model: string;
        latencyMs: number;
      }>("/system/llm/test", {});
      toast.success("Extraction test passed", {
        description: `${result.model} · ${result.latencyMs}ms · structured JSON returned`,
      });
    } catch (error) {
      toast.error("Extraction test failed", {
        description:
          error instanceof Error ? error.message : "Unexpected error.",
      });
    } finally {
      setTestingLlm(false);
    }
  }

  async function saveSafety() {
    setSaving(true);
    try {
      const updated = await patchJson<SystemSettings>("/system/settings", {
        dryRunDefault: dryRun,
        maxApplications: Number(caps.max),
        dailyCap: Number(caps.daily),
      });
      setDryRun(updated.dryRunDefault);
      setCaps({
        max: String(updated.maxApplications),
        daily: String(updated.dailyCap),
      });
      toast.success("Safety settings saved", {
        description: `Dry run ${updated.dryRunDefault ? "on" : "off"} · max ${updated.maxApplications}/batch · cap ${updated.dailyCap}/day.`,
      });
      router.refresh();
    } catch (error) {
      toast.error("Could not save settings", {
        description:
          error instanceof Error ? error.message : "Unexpected error.",
      });
    } finally {
      setSaving(false);
    }
  }

  async function resetData() {
    setResetting(true);
    try {
      await postJson("/system/data/reset", { confirm: "RESET" });
      setConfirmOpen(false);
      toast.success("Workspace reset", {
        description: "Applications, jobs, and scrape runs were cleared.",
      });
      router.refresh();
    } catch (error) {
      toast.error("Could not reset data", {
        description:
          error instanceof Error ? error.message : "Unexpected error.",
      });
    } finally {
      setResetting(false);
    }
  }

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
                {session.connected ? (
                  <span className="absolute inline-flex size-full animate-pulse-ring bg-success" />
                ) : null}
                <span
                  className={cn(
                    "relative inline-flex size-2",
                    session.connected ? "bg-success" : "bg-warning",
                  )}
                />
              </span>
              <div>
                <p className="text-[13px] font-medium">
                  {session.connected ? "Connected" : "Not connected"}
                </p>
                <p className="text-[11px] text-muted-foreground">
                  Checked {timeAgo(session.lastCheckedAt)}
                  {session.expiresAt
                    ? ` · expires ${new Date(session.expiresAt).toLocaleDateString()}`
                    : ""}
                </p>
              </div>
            </div>
            <Badge variant={session.connected ? "success" : "warning"}>
              {session.connected ? "Healthy" : "Check"}
            </Badge>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button variant="outline" onClick={checkSession} disabled={checking}>
              <RotateCcw className={checking ? "animate-spin" : undefined} />
              {checking ? "Checking…" : "Check now"}
            </Button>
            <Button variant="ghost" onClick={reconnect} disabled={connecting}>
              {connecting ? "Waiting for login…" : "Reconnect session"}
            </Button>
          </div>
          <p className="mt-4 text-[11px] leading-relaxed text-muted-foreground">
            Reconnecting opens a headed browser on the server. Session cookies
            are stored by the backend and treated like a password.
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
            <p className="mt-1 font-mono text-[13px]">
              {settings.senderEmail || "Not configured"}
            </p>
          </div>
          <div className="mt-4 space-y-1.5">
            <Label htmlFor="test-email">Test recipient</Label>
            <Input
              id="test-email"
              type="email"
              value={testEmail}
              onChange={(event) => setTestEmail(event.target.value)}
              placeholder="you@example.com"
            />
          </div>
          <Button
            variant="outline"
            className="mt-4"
            onClick={gmailTest}
            disabled={testingGmail}
          >
            <MailCheck />
            {testingGmail ? "Sending…" : "Send test email"}
          </Button>
          <p className="mt-4 text-[11px] leading-relaxed text-muted-foreground">
            Sending requires a Gmail app password configured on the backend.
            Status: {system.gmail === "connected" ? "connected" : "not configured"}.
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
              <p className="mt-1 text-[13px] font-medium capitalize">
                {settings.llmProvider}
              </p>
            </div>
            <div className={fieldClass}>
              <p className="text-[10px] tracking-[0.12em] text-muted-foreground">
                MODEL
              </p>
              <p className="mt-1 truncate font-mono text-[12px]">
                {settings.llmModel}
              </p>
            </div>
          </div>
          <Button
            variant="outline"
            className="mt-4"
            onClick={llmTest}
            disabled={testingLlm}
          >
            <CheckCircle2 />
            {testingLlm ? "Testing…" : "Run extraction test"}
          </Button>
          <p className="mt-4 text-[11px] leading-relaxed text-muted-foreground">
            Status: {system.ai === "operational" ? "operational" : "degraded"}.
            The test sends one small prompt to the configured model.
          </p>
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
                onChange={(event) =>
                  setCaps({ ...caps, max: event.target.value })
                }
                inputMode="numeric"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="daily-cap">Daily send cap</Label>
              <Input
                id="daily-cap"
                value={caps.daily}
                onChange={(event) =>
                  setCaps({ ...caps, daily: event.target.value })
                }
                inputMode="numeric"
              />
            </div>
          </div>
          <Button className="mt-4" onClick={saveSafety} disabled={saving}>
            {saving ? "Saving…" : "Save safety settings"}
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
              <CardDescription>Export or reset the workspace.</CardDescription>
            </div>
            <CardIcon icon={Database} />
          </div>
        </CardHeader>
        <CardContent className="pt-4">
          <Button variant="outline" asChild>
            <a href={downloadUrl("/system/export/applications.csv")}>
              <Download />
              Export applications (CSV)
            </a>
          </Button>
          <div className="mt-4 border border-destructive/30 bg-destructive/[0.04] p-3">
            <p className="flex items-center gap-1.5 text-[13px] font-medium text-destructive">
              <Trash2 className="size-3.5" />
              Danger zone
            </p>
            <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
              Delete every application, job, scrape run, and tailored resume.
              This cannot be undone.
            </p>
            <Button
              variant="destructive"
              size="sm"
              className="mt-3"
              onClick={() => setConfirmOpen(true)}
            >
              Reset workspace data
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card className="lg:col-span-2">
        <CardHeader className="border-b border-border/70 pb-3">
          <CardTitle>About this workspace</CardTitle>
          <CardDescription>
            ApplyFlow frontend · backend v{system.version}
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-0 pt-0 sm:grid-cols-3">
          {[
            {
              label: "Backend",
              value: system.database === "ok" ? "Connected" : "Degraded",
              hint: `Uptime ${Math.floor(system.uptimeSeconds / 60)}m`,
            },
            {
              label: "Data source",
              value: "MongoDB",
              hint: "Live backend records",
            },
            {
              label: "Session",
              value: "httpOnly cookie",
              hint: "Single user",
            },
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
            <DialogTitle>Reset workspace data?</DialogTitle>
            <DialogDescription>
              This deletes every application, job, scrape run, and tailored
              resume. Your base resume stays uploaded.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setConfirmOpen(false)}
              disabled={resetting}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={resetData}
              disabled={resetting}
            >
              {resetting ? "Resetting…" : "Yes, reset data"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
