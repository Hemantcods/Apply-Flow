import { ArrowRight, ShieldCheck } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { candidate } from "@/data/mock";

export function Cta() {
  return (
    <section className="px-4 py-20 sm:px-6 sm:py-24 lg:px-8">
      <div className="mx-auto max-w-6xl overflow-hidden border border-sidebar bg-sidebar text-[#f2f0e5]">
        <div className="airmail-edge h-[4px] opacity-85" />

        <div className="relative px-6 py-14 text-center sm:px-12 sm:py-16">
          <span className="stamp-mark inline-block -rotate-2 border-[#d7b36a]/70 px-2.5 py-1 text-[10px] text-[#d7b36a]">
            Single-user workspace · no signup
          </span>

          <h2 className="mx-auto mt-6 max-w-2xl text-balance font-display text-[34px] font-medium leading-[1.02] tracking-[-0.025em] sm:text-[44px]">
            Stop rewriting the same resume. Start sending work you can stand behind.
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-pretty text-[14px] leading-relaxed text-[#f2f0e5]/60 sm:text-[15px]">
            The desk is already signed in as {candidate.name} with 128 applications,
            124 sent emails, and 121 tailored resumes on file.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-2.5">
            <Button
              asChild
              size="lg"
              className="bg-[#e9e7d8] text-[#122b21] hover:bg-[#f2f0e5]"
            >
              <Link href="/login">
                Open the desk
                <ArrowRight />
              </Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="border-white/20 bg-transparent text-[#f2f0e5] hover:bg-white/10"
            >
              <a href="#features">See what it does</a>
            </Button>
          </div>

          <p className="mt-6 inline-flex items-center gap-1.5 text-[11px] text-[#f2f0e5]/45">
            <ShieldCheck className="size-3.5 text-[#9fd9bc]" />
            Every batch waits for your approval before it sends.
          </p>
        </div>

        <div className="airmail-edge h-[4px] opacity-85" />
      </div>
    </section>
  );
}
