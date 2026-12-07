import {
  BarChart3,
  BrainCircuit,
  FileText,
  MailCheck,
  Radar,
  ShieldCheck,
} from "lucide-react";

const features = [
  {
    icon: Radar,
    title: "Find the posts worth answering",
    description:
      "Search LinkedIn hiring posts from the last day, filtered for a real recruiter address before they reach your queue.",
  },
  {
    icon: BrainCircuit,
    title: "Turn a post into a role",
    description:
      "An extraction model reads the messy post and returns the title, company, contact, skills, salary hint, and source link.",
  },
  {
    icon: FileText,
    title: "Write a resume for this job",
    description:
      "A sharper summary, matched skills, and rewritten project bullets — one document per role, saved and attached.",
  },
  {
    icon: MailCheck,
    title: "Send from your own inbox",
    description:
      "The note goes out under your name and address, with per-batch caps and duplicate protection around it.",
  },
  {
    icon: BarChart3,
    title: "Keep the receipts",
    description:
      "Every send, open, reply, interview, and offer stays attached to the role. No spreadsheet archaeology.",
  },
  {
    icon: ShieldCheck,
    title: "Ship nothing by accident",
    description:
      "Dry-run by default, a typed confirmation at the gate, and a visible review step before the batch leaves.",
  },
];

export function Features() {
  return (
    <section id="features" className="border-b border-border bg-background py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-12 lg:grid-cols-[0.82fr_1.18fr] lg:gap-16">
          <div className="lg:sticky lg:top-24 lg:self-start">
            <p className="flex items-center gap-2 text-[13px] text-primary">
              <span className="h-px w-5 bg-primary/50" />
              <span className="font-display italic">What the desk does</span>
            </p>
            <h2 className="mt-4 font-display text-[34px] font-medium leading-[1.02] tracking-[-0.025em] sm:text-[42px]">
              A whole correspondence department, one person deep.
            </h2>
            <p className="mt-4 max-w-md text-[15px] leading-relaxed text-muted-foreground">
              Job hunting is mostly reading, rewriting, and following up. Each
              part of that loop has a place here, and none of it happens behind
              your back.
            </p>

            <div className="mt-8 max-w-sm border border-border bg-card p-4">
              <p className="flex items-center gap-2 text-[13px] font-medium text-foreground">
                <ShieldCheck className="size-4 text-primary" />
                One review gate, always
              </p>
              <p className="mt-1.5 text-[12px] leading-relaxed text-muted-foreground">
                Scraping and tailoring can run on their own. Sending waits for
                you.
              </p>
            </div>
          </div>

          <ul className="border-y border-border">
            {features.map((feature) => {
              const Icon = feature.icon;
              return (
                <li
                  key={feature.title}
                  className="ledger-row group grid gap-3 px-1 py-5 transition-colors hover:bg-card/60 sm:grid-cols-[40px_1fr] sm:gap-5 sm:px-4"
                >
                  <span className="flex size-9 items-center justify-center border border-border bg-card text-primary transition-colors group-hover:border-primary/30 group-hover:bg-primary group-hover:text-primary-foreground">
                    <Icon className="size-4" />
                  </span>
                  <div>
                    <h3 className="font-display text-[19px] leading-tight text-foreground">
                      {feature.title}
                    </h3>
                    <p className="mt-1.5 max-w-xl text-[13px] leading-relaxed text-muted-foreground">
                      {feature.description}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}
