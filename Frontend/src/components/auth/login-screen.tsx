"use client";

import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  LockKeyhole,
  Radar,
  Send,
  Sparkles,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ClientApiError, login } from "@/lib/api/client";

const HIGHLIGHTS = [
  { icon: Radar, title: "Scrape hiring posts", detail: "LinkedIn posts from the last 24 hours." },
  { icon: Sparkles, title: "Tailor every resume", detail: "A resume matched to each role." },
  { icon: Send, title: "Send from your Gmail", detail: "Recruiter emails, tracked end to end." },
];

export function LoginScreen() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  async function signIn(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!password) {
      toast.error("Enter the workspace password");
      return;
    }

    setLoading(true);
    try {
      await login(password);
      toast.success("Welcome back");
      router.replace("/dashboard");
      router.refresh();
    } catch (error) {
      const message =
        error instanceof ClientApiError
          ? error.message
          : "Could not reach the ApplyFlow backend";
      toast.error("Sign in failed", { description: message });
    } finally {
      setLoading(false);
    }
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
            DISPATCH DESK · PRIVATE WORKSPACE
          </p>
        </div>

        <div className="relative max-w-lg px-10 py-10">
          <span className="stamp-mark inline-block -rotate-2 border-[#d7b36a]/70 px-2.5 py-1 text-[10px] text-[#d7b36a]">
            Locked · single-user desk
          </span>

          <h2 className="mt-6 text-balance font-display text-[38px] font-medium leading-[1.02] tracking-[-0.025em]">
            One desk for the whole{" "}
            <span className="display-italic text-[#9fd9bc]">outbound search.</span>{" "}
            Sign the register to open it.
          </h2>

          <p className="mt-4 max-w-md text-[14px] leading-relaxed text-white/55">
            Scrape LinkedIn hiring posts, tailor a resume for every role, and
            send each email from your own Gmail — with the whole pipeline on one
            page.
          </p>

          <div className="mt-8 grid grid-cols-3 border-y border-white/12">
            {HIGHLIGHTS.map((item, index) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className={
                    index > 0
                      ? "border-l border-white/12 py-4 pl-4"
                      : "py-4 pr-4"
                  }
                >
                  <Icon className="size-4 text-[#9fd9bc]" />
                  <p className="mt-2 text-[12px] font-medium text-white/85">
                    {item.title}
                  </p>
                  <p className="mt-1 text-[10px] leading-snug text-white/40">
                    {item.detail}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        <div className="relative mx-10 mb-10 border border-white/12 p-4">
          <p className="text-[10px] tracking-[0.14em] text-white/40">
            WHAT LEAVES THE DESK
          </p>
          <p className="mt-2 text-[13px] leading-relaxed text-white/55">
            Nothing is sent until you approve it. Dry-run mode lets you review
            every tailored resume and email before a single message goes out.
          </p>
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
          <span className="inline-flex items-center gap-1.5 border border-border bg-muted px-2.5 py-1 text-[11px] font-medium text-muted-foreground">
            <LockKeyhole className="size-3" />
            Private workspace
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
                Enter the shared workspace password to open the desk.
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

              <p className="text-[11px] text-muted-foreground">
                The password is configured on the server as{" "}
                <span className="font-mono text-foreground">APP_LOGIN_PASSWORD</span>.
              </p>
            </form>

            <div className="mt-8 border border-border bg-card">
              <div className="airmail-edge h-[3px] opacity-70" />
              <div className="p-4">
                <div className="flex items-center gap-2 text-[13px] font-medium">
                  <span className="flex size-7 items-center justify-center border border-border bg-background text-primary">
                    <LockKeyhole className="size-3.5" />
                  </span>
                  Single-user workspace
                </div>
                <p className="mt-2 text-[12px] leading-relaxed text-muted-foreground">
                  One candidate, one Gmail sender, and one LinkedIn session. No
                  accounts, teams, or tenants.
                </p>
              </div>
            </div>
          </div>
        </div>

        <p className="text-center text-[11px] text-muted-foreground">
          Session is stored in an httpOnly cookie and never exposed to scripts.
        </p>
      </div>
    </div>
  );
}
