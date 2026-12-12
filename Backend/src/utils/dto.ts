/**
 * Adapters from the Mongoose models to the API DTOs in `api.md`.
 * The backend stores a few historical field names; every response the
 * frontend sees is normalised here.
 */

type AnyDoc = Record<string, any>;

const COLORS = [
  "#635bff",
  "#0a66c2",
  "#16a34a",
  "#dc2626",
  "#d97706",
  "#7c3aed",
  "#0891b2",
  "#db2777",
  "#4f46e5",
  "#059669",
  "#ea580c",
  "#2563eb",
];

export function companyColor(name: string | null | undefined): string {
  const value = (name || "Unknown").trim();
  let hash = 0;
  for (let i = 0; i < value.length; i++) {
    hash = (hash * 31 + value.charCodeAt(i)) >>> 0;
  }
  return COLORS[hash % COLORS.length];
}

function iso(value: unknown): string | null {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value as string);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

function isoNow(value: unknown): string {
  return iso(value) || new Date(0).toISOString();
}

function idOf(value: unknown): string | null {
  if (!value) return null;
  if (typeof value === "string") return value;
  if (typeof value === "object" && "_id" in (value as AnyDoc)) {
    return String((value as AnyDoc)._id);
  }
  return String(value);
}

function list(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => (typeof item === "string" ? item : String(item ?? "")))
    .map((item) => item.trim())
    .filter(Boolean);
}

function splitSummary(summary: unknown): string[] {
  if (typeof summary !== "string" || !summary.trim()) return [];
  return summary
    .split(/\r?\n|•|\u2022/)
    .map((line) => line.replace(/^[-*]\s*/, "").trim())
    .filter(Boolean);
}

const SKILL_CATEGORIES: { category: string; matches: RegExp }[] = [
  {
    category: "Languages",
    matches:
      /^(typescript|javascript|python|java|c\+\+|c#|go|ruby|php|rust|kotlin|swift|sql|html|css|scala|dart)$/i,
  },
  {
    category: "Frontend",
    matches:
      /^(react|next\.js|nextjs|vue|angular|svelte|tailwind|redux|zustand|html5|css3|sass|vite|webpack)$/i,
  },
  {
    category: "Backend",
    matches:
      /^(node\.js|nodejs|express|nestjs|django|flask|fastapi|spring|laravel|rails|graphql|rest|grpc|fastify)$/i,
  },
  {
    category: "Data & Storage",
    matches:
      /^(mongodb|postgres|postgresql|mysql|redis|sqlite|prisma|mongoose|dynamodb|elasticsearch|kafka|rabbitmq|sql server)$/i,
  },
  {
    category: "Cloud & DevOps",
    matches:
      /^(aws|gcp|azure|docker|kubernetes|terraform|jenkins|github actions|gitlab ci|vercel|netlify|linux|nginx)$/i,
  },
  {
    category: "Tools & Testing",
    matches:
      /^(git|jest|vitest|playwright|cypress|mocha|pytest|postman|figma|jira|eslint|prettier|storybook)$/i,
  },
];

export function groupSkills(skills: string[]): { category: string; items: string[] }[] {
  if (!skills.length) return [];
  const groups = new Map<string, string[]>();
  const fallbackKey = "Skills";

  for (const skill of skills) {
    const found = SKILL_CATEGORIES.find((entry) => entry.matches.test(skill));
    const key = found ? found.category : fallbackKey;
    const bucket = groups.get(key) || [];
    bucket.push(skill);
    groups.set(key, bucket);
  }

  return Array.from(groups.entries()).map(([category, items]) => ({
    category,
    items,
  }));
}

// ---------------------------------------------------------------------------
// Job
// ---------------------------------------------------------------------------

export function jobToDto(job: AnyDoc) {
  const company = job.companyName || "";
  return {
    id: String(job._id),
    title: job.title || "",
    company,
    companyColor: companyColor(company),
    location: job.location || "",
    employmentType: job.employmentType || "",
    experience: job.experienceRequired || "",
    salary: job.salary || "",
    skills: list(job.skills),
    recruiterName: job.recruiterName || "",
    recruiterEmail: job.recruiterEmail || "",
    postedAt: iso(job.postedAt) || iso(job.createdAt),
    source: job.source ? String(job.source) : "LinkedIn",
    status: job.status || "new",
    sourceUrl: job.postUrl || "",
    jobSummary: job.jobSummary || "",
    scrapeJobId: job.scrapeJobId || "",
    createdAt: iso(job.createdAt),
    updatedAt: iso(job.updatedAt),
  };
}

// ---------------------------------------------------------------------------
// Candidate
// ---------------------------------------------------------------------------

export function candidateToDto(candidate: AnyDoc) {
  const rawSkills = list(candidate.skills);
  const storedGroups = Array.isArray(candidate.skillGroups)
    ? candidate.skillGroups
        .map((group: AnyDoc) => ({
          category: group.category || "Skills",
          items: list(group.items),
        }))
        .filter((group: { items: string[] }) => group.items.length)
    : [];

  const experience = Array.isArray(candidate.experience)
    ? candidate.experience.map((item: AnyDoc) => ({
        role: item.role || item.title || "",
        company: item.company || "",
        period: item.period || "",
        location: item.location || "",
        bullets: list(item.bullets).length
          ? list(item.bullets)
          : splitSummary(item.summary),
      }))
    : [];

  const projects = Array.isArray(candidate.projects)
    ? candidate.projects.map((item: AnyDoc) => ({
        name: item.name || "",
        tech: item.tech || list(item.skillsUsed).join(" · "),
        summary: item.summary || "",
        bullets: list(item.bullets).length
          ? list(item.bullets)
          : splitSummary(item.summary),
      }))
    : [];

  return {
    id: String(candidate._id),
    name: candidate.name || "",
    headline: candidate.headline || "",
    email: candidate.email || "",
    phone: candidate.phone || "",
    location: candidate.location || "",
    linkedin: candidate.linkedin || "",
    website: candidate.website || "",
    summary: candidate.summary || "",
    skills: storedGroups.length ? storedGroups : groupSkills(rawSkills),
    experience,
    projects,
    education: Array.isArray(candidate.education)
      ? candidate.education.map((item: AnyDoc) => ({
          school: item.school || "",
          degree: item.degree || "",
          period: item.period || "",
        }))
      : [],
    certifications: list(candidate.certifications),
    parsedAt: iso(candidate.parsedAt),
    updatedAt: iso(candidate.updatedAt),
  };
}

// ---------------------------------------------------------------------------
// Scrape job
// ---------------------------------------------------------------------------

export function scrapeJobToDto(job: AnyDoc) {
  const counts = job.counts || {};
  return {
    id: String(job._id),
    query: job.query || "",
    status: job.status || "queued",
    stage: job.stage || "scrape",
    progress: job.progress || 0,
    options: {
      maxPosts: job.options?.maxPosts ?? 25,
      postedWithinHours: job.options?.postedWithinHours ?? 24,
      requireEmail: job.options?.requireEmail ?? true,
      autoProcess: job.options?.autoProcess ?? true,
    },
    counts: {
      found: counts.found || 0,
      kept: counts.kept || 0,
      withEmail: counts.withEmail || 0,
      processed: counts.processed || 0,
      jobsCreated: counts.jobsCreated || 0,
      failed: counts.failed || 0,
    },
    durationMs: job.durationMs ?? null,
    error: job.error ?? null,
    startedAt: iso(job.startedAt),
    finishedAt: iso(job.finishedAt),
    createdAt: iso(job.createdAt),
    updatedAt: iso(job.updatedAt),
  };
}

export function rawPostToDto(post: AnyDoc) {
  return {
    id: String(post._id),
    postUrl: post.postUrl || "",
    content: post.content || "",
    authorName: post.authorName || "",
    postedAt: iso(post.postedAt),
    scrapedAt: iso(post.scrapedAt) || iso(post.createdAt),
    hasEmail: Boolean(post.content && /[^\s@]+@[^\s@]+\.[^\s@]+/.test(post.content)),
    processingStatus: post.processingStatus || "pending",
    error: post.llmError ?? null,
  };
}

// ---------------------------------------------------------------------------
// Application batch
// ---------------------------------------------------------------------------

export function batchToDto(batch: AnyDoc) {
  const counts = batch.counts || {};
  return {
    id: String(batch._id),
    status: batch.status || "pending",
    mode: batch.mode || (batch.options?.dryRun ? "dry_run" : "live"),
    totalJobs: batch.totalJobs || 0,
    counts: {
      processed: counts.processed ?? batch.completedJobs ?? 0,
      sent: counts.sent ?? 0,
      failed: counts.failed ?? batch.failedJobs ?? 0,
      skipped: counts.skipped ?? 0,
    },
    progress: batch.progress ?? 0,
    error: batch.error ?? null,
    startedAt: iso(batch.startedAt),
    finishedAt: iso(batch.finishedAt),
    createdAt: iso(batch.createdAt),
    updatedAt: iso(batch.updatedAt),
  };
}

// ---------------------------------------------------------------------------
// Application
// ---------------------------------------------------------------------------

export function applicationToDto(application: AnyDoc) {
  const job = application.jobId && typeof application.jobId === "object"
    ? application.jobId
    : null;

  const jobTitle = application.jobTitle || job?.title || "";
  const company = application.company || job?.companyName || "";
  const resumeId = application.resumeId;

  return {
    id: String(application._id),
    batchId: idOf(application.batchId),
    resumeId: idOf(resumeId),
    jobId: idOf(application.jobId),
    jobTitle,
    company,
    companyColor: companyColor(company),
    recruiterName: application.recruiterName || job?.recruiterName || "",
    recruiterEmail: application.recruiterEmail || job?.recruiterEmail || "",
    location: application.location || job?.location || "",
    employmentType: application.employmentType || job?.employmentType || "",
    salary: application.salary || job?.salary || "",
    status: application.status || "sent",
    sentAt: iso(application.appliedAt) || isoNow(application.createdAt),
    repliedAt: iso(application.repliedAt),
    tailored: Boolean(resumeId || application.tailoredResumePath),
    emailSubject: application.emailSubject || "",
    emailBody: application.emailBody || "",
    tailoredSummary: application.tailoredSummary || "",
    matchedSkills: list(application.matchedSkills),
    jobSummary: application.jobSummary || job?.jobSummary || "",
    sourceUrl: application.sourceUrl || job?.postUrl || "",
    error: application.error ?? null,
    createdAt: iso(application.createdAt),
    updatedAt: iso(application.updatedAt),
  };
}

// ---------------------------------------------------------------------------
// Tailored resume
// ---------------------------------------------------------------------------

export function tailoredResumeToDto(resume: AnyDoc) {
  return {
    id: String(resume._id),
    applicationId: idOf(resume.applicationId),
    jobTitle: resume.jobTitle || "",
    company: resume.company || "",
    summary: resume.summary || "",
    matchedSkills: list(resume.matchedSkills),
    fileName: resume.fileName || "resume.docx",
    createdAt: iso(resume.createdAt),
  };
}
