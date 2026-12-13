import { Sparkles } from "lucide-react";

import { cn } from "@/lib/utils";
import type { Candidate } from "@/types";

export function ResumePaper({
  candidate,
  summary,
  matchedSkills = [],
  tailoredFor,
  className,
}: {
  candidate: Candidate;
  summary?: string;
  matchedSkills?: string[];
  tailoredFor?: { company: string; role: string };
  className?: string;
}) {
  const highlighted = new Set(matchedSkills.map((skill) => skill.toLowerCase()));
  const resumeSummary = summary ?? candidate.summary;

  return (
    <div className={cn("space-y-3", className)}>
      {tailoredFor ? (
        <div className="flex items-center gap-2 border border-primary/20 bg-primary/[0.06] px-3 py-2 text-[11px] text-primary">
          <Sparkles className="size-3.5" />
          <span>
            Tailored for{" "}
            <span className="font-semibold">{tailoredFor.company}</span> ·{" "}
            {tailoredFor.role}
          </span>
        </div>
      ) : null}

      <div className="paper overflow-hidden">
        <div className="border-b border-[#e0ddcf] px-8 pb-4 pt-8">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-display text-[28px] leading-none tracking-[-0.02em] text-[#1e2b24]">
              {candidate.name}
            </h2>
            <span className="stamp-mark -rotate-1 border-[#a93b2c] px-1.5 py-0.5 text-[9px] text-[#a93b2c]">
              {tailoredFor ? "Tailored" : "Master"}
            </span>
          </div>
          <p className="mt-0.5 text-sm text-slate-600">{candidate.headline}</p>
          <p className="mt-2 text-[11px] leading-relaxed text-slate-500">
            {candidate.email} · {candidate.phone} · {candidate.location}
            <br />
            {candidate.linkedin} · {candidate.website}
          </p>
        </div>

        <div className="space-y-5 px-8 py-6 text-[12px] leading-relaxed text-slate-700">
          <section>
            <h3 className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-900">
              Summary
            </h3>
            <p className="mt-1.5">{resumeSummary}</p>
          </section>

          <section>
            <h3 className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-900">
              Technical skills
            </h3>
            <div className="mt-1.5 space-y-1">
              {candidate.skills.map((group) => (
                <p key={group.category}>
                  <span className="font-semibold text-slate-900">
                    {group.category}:
                  </span>{" "}
                  {group.items.map((item, index) => {
                    const isMatch = highlighted.has(item.toLowerCase());
                    return (
                      <span key={item}>
                        {index > 0 ? " · " : ""}
                        <span
                          className={cn(
                            isMatch &&
                              "rounded-[1px] bg-[#efe3c8] px-0.5 font-medium text-[#5f4614]",
                          )}
                        >
                          {item}
                        </span>
                      </span>
                    );
                  })}
                </p>
              ))}
            </div>
          </section>

          <section>
            <h3 className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-900">
              Experience
            </h3>
            <div className="mt-2 space-y-3">
              {candidate.experience.map((job) => (
                <div key={job.company}>
                  <div className="flex flex-wrap items-baseline justify-between gap-x-2">
                    <p className="font-semibold text-slate-900">
                      {job.role} · {job.company}
                    </p>
                    <p className="text-[11px] text-slate-500">{job.period}</p>
                  </div>
                  <p className="text-[11px] text-slate-500">{job.location}</p>
                  <ul className="mt-1.5 space-y-1 pl-4">
                    {job.bullets.map((bullet) => (
                      <li key={bullet} className="list-disc marker:text-slate-400">
                        {bullet}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>

          <section>
            <h3 className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-900">
              Projects
            </h3>
            <div className="mt-2 space-y-3">
              {candidate.projects.map((project) => (
                <div key={project.name}>
                  <p className="font-semibold text-slate-900">
                    {project.name}{" "}
                    <span className="font-normal text-slate-500">· {project.tech}</span>
                  </p>
                  <p className="mt-0.5">{project.summary}</p>
                  <ul className="mt-1 space-y-0.5 pl-4">
                    {project.bullets.map((bullet) => (
                      <li key={bullet} className="list-disc marker:text-slate-400">
                        {bullet}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>

          <section className="grid gap-4 sm:grid-cols-2">
            <div>
              <h3 className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-900">
                Education
              </h3>
              {candidate.education.map((item) => (
                <div key={item.school} className="mt-1.5">
                  <p className="font-semibold text-slate-900">{item.school}</p>
                  <p className="text-[11px] text-slate-500">
                    {item.degree} · {item.period}
                  </p>
                </div>
              ))}
            </div>
            <div>
              <h3 className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-900">
                Certifications
              </h3>
              <ul className="mt-1.5 space-y-0.5 pl-4">
                {candidate.certifications.map((item) => (
                  <li key={item} className="list-disc marker:text-slate-400">
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </section>
        </div>

        <div className="border-t border-[#e0ddcf] bg-[#f4f2e9] px-8 py-2.5 text-[10px] text-[#7b857d]">
          {tailoredFor
            ? `Tailored by ApplyFlow for ${tailoredFor.company} — ${tailoredFor.role}.`
            : "Master resume profile used as the tailoring base."}
        </div>
      </div>
    </div>
  );
}
