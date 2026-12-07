import { BrainCircuit, FilePenLine, MailCheck, Radar, ShieldCheck } from "lucide-react";

const steps = [
  {
    icon: Radar,
    title: "Scrape",
    description:
      "Search a role. The desk reads the last 24 hours of LinkedIn hiring posts and keeps only those with a contactable recruiter.",
  },
  {
    icon: BrainCircuit,
    title: "Extract",
    description:
      "Messy posts become structured roles: title, company, contact, skills, salary hint, and the source link.",
  },
  {
    icon: FilePenLine,
    title: "Tailor",
    description:
      "Your resume is rewritten for this job — summary, skills, and project bullets — and saved as its own document.",
  },
  {
    icon: MailCheck,
    title: "Send and track",
    description:
      "Approve the batch. JobPilot sends from your inbox, then logs replies, interviews, and offers against each role.",
  },
];

export function HowItWorks() {
  return (
    <section
      id="how-it-works"
      className="border-b border-border bg-muted/45 py-20 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <p className="flex items-center gap-2 text-[13px] text-primary">
              <span className="h-px w-5 bg-primary/50" />
              <span className="font-display italic">The method</span>
            </p>
            <h2 className="mt-4 font-display text-[34px] font-medium leading-[1.02] tracking-[-0.025em] sm:text-[42px]">
              Four steps, one signature.
            </h2>
            <p className="mt-4 text-[15px] leading-relaxed text-muted-foreground">
              The desk can scrape, extract, and tailor on its own. The send needs
              your approval, every time.
            </p>
          </div>

          <div className="flex items-center gap-3 border border-brass/30 bg-brass/[0.07] px-3 py-2">
            <ShieldCheck className="size-4 shrink-0 text-brass" />
            <div>
              <p className="text-[12px] font-medium text-foreground">Review gate</p>
              <p className="text-[11px] text-muted-foreground">No batch sends unsigned.</p>
            </div>
          </div>
        </div>

        <ol className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-4 lg:gap-0">
          {steps.map((step, index) => {
            const Icon = step.icon;
            return (
              <li
                key={step.title}
                className="relative border-t border-border pt-5 lg:pr-8"
              >
                <span className="absolute -top-px left-0 h-px w-10 bg-primary" />
                <div className="flex items-center justify-between">
                  <span className="flex size-8 items-center justify-center rounded-full border border-primary/30 bg-card font-display text-[15px] text-primary">
                    {index + 1}
                  </span>
                  <Icon className="size-4 text-muted-foreground" />
                </div>
                <h3 className="mt-4 font-display text-[20px] text-foreground">
                  {step.title}
                </h3>
                <p className="mt-1.5 max-w-xs text-[13px] leading-relaxed text-muted-foreground">
                  {step.description}
                </p>
              </li>
            );
          })}
        </ol>

        <div className="mt-10 flex flex-col gap-3 border border-border bg-card px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[13px] text-muted-foreground">
            In the demo workspace, the desk has sent{" "}
            <span className="font-medium text-foreground">124 emails</span> with{" "}
            <span className="font-medium text-foreground">121 tailored resumes</span>{" "}
            and earned <span className="font-medium text-foreground">12 replies</span>.
          </p>
          <span className="stamp-mark w-fit -rotate-1 border-stamp px-2 py-0.5 text-[10px] text-stamp">
            Sample data
          </span>
        </div>
      </div>
    </section>
  );
}
