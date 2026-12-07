"use client";

import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { CompanyMark } from "@/components/brand/company-mark";
import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { applications, candidate, stats, systemStatus } from "@/data/mock";
import { SESSION_COOKIE } from "@/lib/constants";
import { formatNumber, timeAgo } from "@/lib/format";

const DEMO_PASSWORD = "demo123";
const recent = applications.slice(0, 4);

export function LoginScreen() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  function signIn(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!password) {
      toast.error("Enter the workspace password");
      return;
    }

    if (password !== DEMO_PASSWORD) {
      toast.error("Incorrect password", {
        description: "This demo uses the password demo123.",
      });
      return;
    }

    setLoading(true);
    document.cookie = `${SESSION_COOKIE}=demo; path=/; max-age=604800; samesite=lax`;
    toast.success("Welcome back, Hemant");
    router.push("/dashboard");
  }

  return (
    <div className="grid min-h-screen bg-background lg:grid-cols-[1.04fr_0.96fr]">
      {/* The desk, from the outside */}
      <div className="relative hidden overflow-hidden bg-sidebar text-[#f2f0e5] lg:flex lg:flex-col lg:justify-between">
        <div className="airmail-edge h-[4px] shrink-0 opacity-85" />
        <div className="pointer-events-none absolute inset-0 dispatch-grid opacity-[0.16]" />

        <div className="relative px-10 pt-10">
          <Logo tone="light" />
          <p className="mt-2 pl-[42px] text-[10px] tracking-[0.16em] text-white/35">
            DISPATCH DESK · DEMO WORKSPACE
          </p>
        </div>

        <div className="relative max-w-lg px-10 py-10">
          <span className="stamp-mark inline-block -rotate-2 border-[#d7b36a]/70 px-2.5 py-1 text-[10px] text-[#d7b36a]">
            Locked · sample correspondence
          </span>

          <h2 className="mt-6 text-balance font-display text-[38px] font-medium leading-[1.02] tracking-[-0.025em]">
            The desk is holding{" "}
            <span className="display-italic text-[#9fd9bc]">
              {formatNumber(stats.totalApplications)} applications.
            </span>{" "}
            Sign the register to open it.
          </h2>

          <p className="mt-4 max-w-md text-[14px] leading-relaxed text-white/55">
            Every tailored resume, every sent email, and every recruiter reply is
            already filed here. Nothing leaves the desk without your approval.
          </p>

          <div className="mt-8 grid grid-cols-3 border-y border-white/12">
            {[
              { value: stats.emailsSent, label: "emails sent" },
              { value: stats.tailoredResumes, label: "resumes tailored" },
              { value: stats.replies, label: "recruiter replies" },
            ].map((item, index) => (
              <div
                key={item.label}
                className={index > 0 ? "border-l border-white/12 py-4 pl-4" : "py-4"}
              >
                <p className="font-display text-[30px] leading-none text-white">
                  {formatNumber(item.value)}
                </p>
                <p className="mt-1.5 text-[11px] leading-snug text-white/40">
                  {item.label}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="relative mx-10 mb-10 border border-white/12">
          <div className="flex items-center justify-between border-b border-white/12 px-3 py-2">
            <p className="text-[10px] tracking-[0.14em] text-white/40">
              LAST FOUR OUT
            </p>
            <p className="font-mono text-[10px] text-white/30">07 DEC · 15:30 UTC</p>
          </div>
          <div className="divide-y divide-white/[0.08]">
            {recent.map((app) => (
              <div key={app.id} className="flex items-center gap-3 px-3 py-2.5">
                <CompanyMark
                  name={app.company}
                  color={app.companyColor}
                  tone="dark"
                  className="size-7"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[12px] font-medium text-white/85">
                    {app.jobTitle}
                  </p>
                  <p className="truncate text-[10px] text-white/35">
                    {app.company} — {app.recruiterEmail}
                  </p>
                </div>
                <span className="flex shrink-0 items-center gap-1 text-[10px] text-white/35">
                  <CheckCircle2 className="size-3 text-[#9fd9bc]" />
                  {timeAgo(app.sentAt)}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="airmail-edge h-[4px] shrink-0 opacity-85" />
      </div>

      {/* The register */}
      <div className="relative flex flex-col px-5 py-7 sm:px-10">
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-[13px] text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="size-4" />
            Back to site
          </Link>
          <span className="inline-flex items-center gap-1.5 border border-success/25 bg-success/[0.07] px-2.5 py-1 text-[11px] font-medium text-success">
            <span className="relative flex size-1.5">
              <span className="absolute inline-flex size-full animate-pulse-ring rounded-full bg-success" />
              <span className="relative inline-flex size-1.5 rounded-full bg-success" />
            </span>
            {systemStatus.linkedin === "connected" ? "Systems ready" : "Setup needed"}
          </span>
        </div>

        <div className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-sm">
            <div className="lg:hidden">
              <Logo />
            </div>

            <div className="mt-8 lg:mt-0">
              <span className="stamp-mark inline-flex -rotate-1 items-center gap-1.5 border-primary px-2 py-1 text-[10px] text-primary">
                <LockKeyhole className="size-3" />
                Access slip
              </span>
              <h1 className="mt-4 font-display text-[34px] font-medium leading-[1.03] tracking-[-0.025em]">
                Sign the register
              </h1>
              <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground">
                This is a locked demo workspace. Use{" "}
                <span className="border border-border bg-muted px-1.5 py-0.5 font-mono text-[11px] text-foreground">
                  demo123
                </span>{" "}
                to open the desk.
              </p>
            </div>

            <form onSubmit={signIn} className="mt-7 space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="password">Workspace password</Label>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="Enter password"
                    autoComplete="current-password"
                    className="pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((value) => !value)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {showPassword ? (
                      <EyeOff className="size-4" />
                    ) : (
                      <Eye className="size-4" />
                    )}
                  </button>
                </div>
              </div>

              <Button type="submit" className="h-10 w-full" disabled={loading}>
                {loading ? "Unlocking…" : "Open the desk"}
                {!loading ? <ArrowRight /> : null}
              </Button>

              <div className="flex items-center justify-between text-[11px]">
                <button
                  type="button"
                  onClick={() => setPassword(DEMO_PASSWORD)}
                  className="font-medium text-primary hover:underline"
                >
                  Use demo password
                </button>
                <span className="text-muted-foreground">Demo mode · no real login</span>
              </div>
            </form>

            <div className="mt-8 border border-border bg-card">
              <div className="airmail-edge h-[3px] opacity-70" />
              <div className="p-4">
                <div className="flex items-center gap-2 text-[13px] font-medium">
                  <span className="flex size-7 items-center justify-center border border-border bg-background text-primary">
                    <Mail className="size-3.5" />
                  </span>
                  Register held for {candidate.name}
                </div>
                <div className="mt-3 grid grid-cols-3 gap-2 border-t border-border pt-3">
                  {[
                    { value: stats.totalApplications, label: "applications" },
                    { value: stats.emailsSent, label: "emails sent" },
                    { value: stats.tailoredResumes, label: "tailored" },
                  ].map((item) => (
                    <div key={item.label}>
                      <p className="font-display text-[19px] leading-none">
                        {formatNumber(item.value)}
                      </p>
                      <p className="mt-1 text-[10px] text-muted-foreground">
                        {item.label}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        <p className="text-center text-[11px] text-muted-foreground">
          Dummy data only. The frontend is not connected to the backend yet.
        </p>
      </div>
    </div>
  );
}
