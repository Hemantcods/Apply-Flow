import { ArrowLeft, MailQuestion } from "lucide-react";
import Link from "next/link";

import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col bg-background">
      <div className="airmail-edge h-[4px] opacity-80" />
      <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-5 py-8 sm:px-8">
        <Link href="/" aria-label="JobPilot home">
          <Logo />
        </Link>

        <div className="flex flex-1 items-center py-14">
          <div className="max-w-xl">
            <span className="stamp-mark inline-block rotate-2 border-stamp px-2.5 py-1 text-[11px] text-stamp">
              Return to sender
            </span>
            <p className="mt-6 font-mono text-[11px] tracking-[0.16em] text-muted-foreground">
              POSTMARK 404 · UNDELIVERABLE
            </p>
            <h1 className="mt-3 font-display text-[44px] font-medium leading-[0.98] tracking-[-0.03em] sm:text-[58px]">
              This letter never reached a desk.
            </h1>
            <p className="mt-4 max-w-md text-[14px] leading-relaxed text-muted-foreground">
              The page you asked for is not in the ledger. It may have been filed
              elsewhere, or the address was mistyped.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-2.5">
              <Button asChild>
                <Link href="/">
                  <ArrowLeft />
                  Back to the front desk
                </Link>
              </Button>
              <Button asChild variant="outline">
                <Link href="/dashboard">
                  <MailQuestion />
                  Open the dashboard
                </Link>
              </Button>
            </div>
          </div>
        </div>

        <p className="border-t border-border pt-4 text-[11px] text-muted-foreground">
          JobPilot demo · nothing was sent, because nothing is connected.
        </p>
      </div>
    </main>
  );
}
