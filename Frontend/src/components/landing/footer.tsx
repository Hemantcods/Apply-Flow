import Link from "next/link";

import { Logo } from "@/components/brand/logo";

export function Footer() {
  return (
    <footer className="border-t border-border bg-background">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[1.3fr_1fr] lg:px-8">
        <div>
          <Logo />
          <p className="mt-3 max-w-sm text-[13px] leading-relaxed text-muted-foreground">
            A job-application desk that scrapes, tailors, sends, and keeps the
            receipt — with a human review gate at every send.
          </p>
          <p className="mt-5 text-[11px] text-muted-foreground/80">
            Built as a frontend demo. Sample data only; no backend connected.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-8 text-[13px] sm:grid-cols-3">
          <div>
            <p className="mb-3 text-[11px] tracking-[0.12em] text-muted-foreground">
              PRODUCT
            </p>
            <div className="space-y-2">
              <a href="#features" className="block text-foreground/75 hover:text-foreground">
                What it does
              </a>
              <a href="#how-it-works" className="block text-foreground/75 hover:text-foreground">
                The method
              </a>
              <a href="#preview" className="block text-foreground/75 hover:text-foreground">
                Preview
              </a>
            </div>
          </div>
          <div>
            <p className="mb-3 text-[11px] tracking-[0.12em] text-muted-foreground">
              WORKSPACE
            </p>
            <div className="space-y-2">
              <Link href="/login" className="block text-foreground/75 hover:text-foreground">
                Sign in
              </Link>
              <Link href="/dashboard" className="block text-foreground/75 hover:text-foreground">
                Dashboard
              </Link>
              <Link
                href="/dashboard/settings"
                className="block text-foreground/75 hover:text-foreground"
              >
                Settings
              </Link>
            </div>
          </div>
          <div>
            <p className="mb-3 text-[11px] tracking-[0.12em] text-muted-foreground">
              DEMO
            </p>
            <div className="space-y-2 text-muted-foreground">
              <p>Deterministic mocks</p>
              <p>Demo password</p>
              <p className="font-mono text-[12px] text-foreground/75">demo123</p>
            </div>
          </div>
        </div>
      </div>

      <div className="border-t border-border">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-5 text-[11px] text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <p>© 2026 JobPilot. Built as a frontend demo.</p>
          <p>
            Scraping and bulk email must respect LinkedIn&apos;s terms and anti-spam
            law.
          </p>
        </div>
      </div>
    </footer>
  );
}
