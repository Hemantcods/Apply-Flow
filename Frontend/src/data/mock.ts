import type {
  Activity,
  Application,
  ApplicationStatus,
  Candidate,
  ChartPoint,
  DashboardStats,
  FunnelStage,
  Job,
  ScrapeRun,
  SystemStatus,
} from "@/types";

/**
 * Deterministic dummy data. The UI is fully functional against these records
 * and can later be swapped for the real API without touching the components.
 */

const NOW = new Date("2026-12-07T15:30:00.000Z");
const DAY = 86_400_000;

function mulberry32(seed: number) {
  return function random() {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const random = mulberry32(20261207);

function pick<T>(items: T[]): T {
  return items[Math.floor(random() * items.length)];
}

function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

const COMPANIES = [
  { name: "Stripe", color: "#635bff", domain: "stripe.com" },
  { name: "Notion", color: "#111827", domain: "notion.so" },
  { name: "Vercel", color: "#000000", domain: "vercel.com" },
  { name: "Linear", color: "#5e6ad2", domain: "linear.app" },
  { name: "Figma", color: "#f24e1e", domain: "figma.com" },
  { name: "Datadog", color: "#632ca6", domain: "datadoghq.com" },
  { name: "Airbnb", color: "#ff5a5f", domain: "airbnb.com" },
  { name: "Shopify", color: "#5e8e3e", domain: "shopify.com" },
  { name: "Atlassian", color: "#0052cc", domain: "atlassian.com" },
  { name: "Cloudflare", color: "#f38020", domain: "cloudflare.com" },
  { name: "Supabase", color: "#3ecf8e", domain: "supabase.com" },
  { name: "GitHub", color: "#24292f", domain: "github.com" },
  { name: "Slack", color: "#611f69", domain: "slack.com" },
  { name: "Spotify", color: "#1db954", domain: "spotify.com" },
  { name: "Coinbase", color: "#0052ff", domain: "coinbase.com" },
  { name: "Ramp", color: "#1f2937", domain: "ramp.com" },
] as const;

const ROLES = [
  "Senior Frontend Engineer",
  "Full-Stack Engineer",
  "React Engineer",
  "Software Engineer, Platform",
  "Senior Software Engineer",
  "Frontend Developer",
  "Product Engineer",
  "TypeScript Engineer",
  "Staff Engineer, Web",
  "React Native Engineer",
  "AI Product Engineer",
  "Full-Stack Developer",
] as const;

const LOCATIONS = [
  "Remote — US",
  "San Francisco, CA",
  "New York, NY",
  "Remote — EU",
  "Austin, TX",
  "Seattle, WA",
  "London, UK",
  "Berlin, DE",
] as const;

const EMPLOYMENT = ["Full-time", "Full-time · Remote", "Contract", "Full-time"] as const;

const SALARIES = [
  "$150k – $190k",
  "$140k – $175k",
  "$165k – $205k",
  "$130k – $165k",
  "$175k – $220k",
  "$145k – $185k",
] as const;

const FIRST_NAMES = [
  "Ava",
  "Noah",
  "Mia",
  "Liam",
  "Zoe",
  "Ethan",
  "Priya",
  "Lucas",
  "Sofia",
  "Mason",
  "Emma",
  "Kai",
] as const;

const LAST_NAMES = [
  "Chen",
  "Patel",
  "Nguyen",
  "Garcia",
  "Kim",
  "Johnson",
  "Silva",
  "Brown",
  "Khan",
  "Martinez",
  "Wilson",
  "Lee",
] as const;

const SKILL_POOL = [
  "TypeScript",
  "React",
  "Next.js",
  "Node.js",
  "GraphQL",
  "PostgreSQL",
  "AWS",
  "Docker",
  "Tailwind CSS",
  "Redis",
  "Kubernetes",
  "Playwright",
  "Python",
  "System Design",
  "Design Systems",
  "REST APIs",
];

const TAILORED_SUMMARIES = [
  "Full-stack engineer with 6+ years shipping TypeScript, React, and Node.js products at scale. Deep experience building design systems, improving Core Web Vitals, and owning features end-to-end — excited to bring that to {company}'s {role} team.",
  "Product-minded engineer who turns ambiguous problems into shipped interfaces. 6+ years across React, Next.js, and distributed Node services, with a track record of cutting page load times by 45% and mentoring engineers.",
  "Senior engineer focused on reliable, accessible web platforms. Built and scaled React applications used by millions, led migrations to TypeScript, and partnered closely with design and product to ship faster.",
  "Full-stack developer with strong foundations in React, TypeScript, and cloud infrastructure. Experienced in owning services from schema design through deployment, observability, and on-call.",
] as const;

const JOB_SUMMARIES = [
  "Own the end-to-end experience for a fast-growing product area. You will ship customer-facing features in React and TypeScript, partner with design, and raise the bar for frontend quality.",
  "Join a small product team building tools used by thousands of companies. This role spans React, Node.js, and PostgreSQL with a strong emphasis on craft and velocity.",
  "We are looking for an engineer who cares about performance, accessibility, and developer experience. You will work across the stack and help shape our technical direction.",
  "Help build the next generation of our platform. You will design APIs, improve reliability, and ship polished interfaces alongside a senior, low-ego team.",
] as const;

function makeRecruiter(company: (typeof COMPANIES)[number]) {
  const first = pick([...FIRST_NAMES]);
  const last = pick([...LAST_NAMES]);
  return {
    recruiterName: `${first} ${last}`,
    recruiterEmail: `${first.toLowerCase()}.${last.toLowerCase()}@${company.domain}`,
  };
}

function makeTailoredSummary(company: string, role: string) {
  return pick([...TAILORED_SUMMARIES])
    .replaceAll("{company}", company)
    .replaceAll("{role}", role);
}

function makeMatchedSkills(role: string) {
  const base = ["TypeScript", "React", "Next.js"];
  if (role.toLowerCase().includes("full-stack")) base.push("Node.js", "PostgreSQL");
  if (role.toLowerCase().includes("platform")) base.push("AWS", "Docker");
  if (role.toLowerCase().includes("ai")) base.push("Python", "REST APIs");
  if (role.toLowerCase().includes("staff")) base.push("System Design");
  return Array.from(new Set([...base, ...shuffle([...SKILL_POOL]).slice(0, 2)])).slice(0, 5);
}

function makeEmailBody(app: {
  recruiterName: string;
  jobTitle: string;
  company: string;
  matchedSkills: string[];
}) {
  const firstName = app.recruiterName.split(" ")[0];
  return `Hi ${firstName},

I came across your LinkedIn post for the ${app.jobTitle} role at ${app.company} and wanted to share my profile.

I have spent the last 6+ years building production web platforms with TypeScript, React, and Node.js. Most recently I led the rebuild of a customer-facing dashboard used by 40k+ users, cutting page load time by 45% and reducing frontend errors by 60%.

For this role, I have attached a resume tailored to ${app.company}, highlighting my experience with ${app.matchedSkills
    .slice(0, 3)
    .join(", ")}.

Would you be open to a quick conversation this week? I am happy to share more detail or jump on a call.

Best regards,
Hemant Yadav
hemant.yadav@example.com · +1 (415) 555-0142
linkedin.com/in/hemantyadav`;
}

const STATUS_POOL: ApplicationStatus[] = [
  ...Array<ApplicationStatus>(78).fill("sent"),
  ...Array<ApplicationStatus>(34).fill("opened"),
  ...Array<ApplicationStatus>(7).fill("replied"),
  ...Array<ApplicationStatus>(3).fill("interview"),
  ...Array<ApplicationStatus>(1).fill("offer"),
  ...Array<ApplicationStatus>(1).fill("rejected"),
  ...Array<ApplicationStatus>(4).fill("failed"),
];

const STATUSES = shuffle(STATUS_POOL);
const TAILORED_FLAGS = shuffle([
  ...Array<boolean>(121).fill(true),
  ...Array<boolean>(7).fill(false),
]);

const generatedApplications: Application[] = STATUSES.map((status, index) => {
  const company = pick([...COMPANIES]);
  const role = pick([...ROLES]);
  const location = pick([...LOCATIONS]);
  const employmentType = pick([...EMPLOYMENT]);
  const salary = pick([...SALARIES]);
  const { recruiterName, recruiterEmail } = makeRecruiter(company);
  const matchedSkills = makeMatchedSkills(role);
  const daysAgo = Math.floor(random() * 32);
  const sentAt = new Date(
    NOW.getTime() - daysAgo * DAY - Math.floor(random() * 10) * 3_600_000,
  );
  const isReply = ["replied", "interview", "offer", "rejected"].includes(status);
  const repliedAt = isReply
    ? new Date(
        Math.min(NOW.getTime(), sentAt.getTime() + Math.floor(random() * 5 + 1) * DAY),
      )
    : null;
  const tailored = TAILORED_FLAGS[index];

  return {
    id: `app-${String(index + 1).padStart(3, "0")}`,
    batchId: null,
    resumeId: `res-${String(index + 1).padStart(3, "0")}`,
    jobId: null,
    jobTitle: role,
    company: company.name,
    companyColor: company.color,
    recruiterName,
    recruiterEmail,
    location,
    employmentType,
    salary,
    status,
    sentAt: sentAt.toISOString(),
    repliedAt: repliedAt?.toISOString() ?? null,
    tailored,
    emailSubject: `Application: ${role} at ${company.name} — Hemant Yadav`,
    emailBody: makeEmailBody({
      recruiterName,
      jobTitle: role,
      company: company.name,
      matchedSkills,
    }),
    tailoredSummary: makeTailoredSummary(company.name, role),
    matchedSkills,
    jobSummary: pick([...JOB_SUMMARIES]),
    sourceUrl: `https://www.linkedin.com/posts/hiring-${company.name.toLowerCase()}-${index}`,
  };
}).sort((a, b) => +new Date(b.sentAt) - +new Date(a.sentAt));

export const applications: Application[] = generatedApplications;

export const jobs: Job[] = Array.from({ length: 18 }, (_, index) => {
  const company = COMPANIES[index % COMPANIES.length];
  const role = ROLES[(index * 5) % ROLES.length];
  const { recruiterName, recruiterEmail } = makeRecruiter(company);
  const status: Job["status"] =
    index % 6 === 0 ? "applied" : index % 7 === 0 ? "shortlisted" : "new";
  return {
    id: `job-${String(index + 1).padStart(3, "0")}`,
    title: role,
    company: company.name,
    companyColor: company.color,
    location: LOCATIONS[index % LOCATIONS.length],
    employmentType: EMPLOYMENT[index % EMPLOYMENT.length],
    experience: index % 3 === 0 ? "5+ years" : "3–5 years",
    salary: SALARIES[index % SALARIES.length],
    skills: shuffle([...SKILL_POOL]).slice(0, 5),
    recruiterName,
    recruiterEmail,
    postedAt: new Date(NOW.getTime() - (index + 1) * DAY - random() * DAY).toISOString(),
    source: "LinkedIn",
    status,
    sourceUrl: `https://www.linkedin.com/posts/hiring-${company.name.toLowerCase()}-${index}`,
  };
});

export const scrapeRuns: ScrapeRun[] = [
  {
    id: "scr-007",
    query: "react typescript remote",
    status: "completed",
    postsFound: 86,
    postsKept: 24,
    jobsCreated: 21,
    startedAt: new Date(NOW.getTime() - 2 * 3_600_000).toISOString(),
    duration: "2m 14s",
  },
  {
    id: "scr-006",
    query: "next.js engineer",
    status: "completed",
    postsFound: 64,
    postsKept: 19,
    jobsCreated: 17,
    startedAt: new Date(NOW.getTime() - 22 * 3_600_000).toISOString(),
    duration: "1m 48s",
  },
  {
    id: "scr-005",
    query: "full stack node.js",
    status: "completed",
    postsFound: 71,
    postsKept: 16,
    jobsCreated: 14,
    startedAt: new Date(NOW.getTime() - 2 * DAY).toISOString(),
    duration: "2m 05s",
  },
  {
    id: "scr-004",
    query: "staff frontend engineer",
    status: "completed",
    postsFound: 52,
    postsKept: 11,
    jobsCreated: 10,
    startedAt: new Date(NOW.getTime() - 3 * DAY).toISOString(),
    duration: "1m 31s",
  },
  {
    id: "scr-003",
    query: "react native",
    status: "failed",
    postsFound: 0,
    postsKept: 0,
    jobsCreated: 0,
    startedAt: new Date(NOW.getTime() - 4 * DAY).toISOString(),
    duration: "0m 42s",
    error: "LinkedIn session expired",
  },
  {
    id: "scr-002",
    query: "platform engineer",
    status: "completed",
    postsFound: 48,
    postsKept: 14,
    jobsCreated: 12,
    startedAt: new Date(NOW.getTime() - 5 * DAY).toISOString(),
    duration: "1m 57s",
  },
  {
    id: "scr-001",
    query: "typescript developer",
    status: "completed",
    postsFound: 91,
    postsKept: 26,
    jobsCreated: 22,
    startedAt: new Date(NOW.getTime() - 6 * DAY).toISOString(),
    duration: "2m 22s",
  },
];

export const candidate: Candidate = {
  id: "cand-001",
  name: "Hemant Yadav",
  headline: "Senior Full-Stack Engineer · TypeScript, React, Node.js",
  email: "hemant.yadav@example.com",
  phone: "+1 (415) 555-0142",
  location: "San Francisco, CA",
  linkedin: "linkedin.com/in/hemantyadav",
  website: "hemantyadav.dev",
  summary:
    "Full-stack engineer with 6+ years building fast, accessible, and reliable web products. I specialize in React, TypeScript, and Node.js, with a strong focus on performance, design systems, and developer experience.",
  skills: [
    {
      category: "Frontend",
      items: [
        "TypeScript",
        "React",
        "Next.js",
        "Tailwind CSS",
        "Design Systems",
        "Accessibility",
      ],
    },
    {
      category: "Backend",
      items: ["Node.js", "Express", "GraphQL", "PostgreSQL", "Redis", "REST APIs"],
    },
    {
      category: "Cloud & tools",
      items: ["AWS", "Docker", "Kubernetes", "Playwright", "GitHub Actions", "Terraform"],
    },
  ],
  experience: [
    {
      role: "Senior Software Engineer",
      company: "Northstar Labs",
      period: "2022 — Present",
      location: "San Francisco, CA",
      bullets: [
        "Led the rebuild of the customer dashboard used by 40k+ users, cutting p75 load time by 45% and frontend errors by 60%.",
        "Designed a shared component library adopted by 5 product teams, reducing new-feature build time by ~30%.",
        "Implemented end-to-end Playwright coverage for critical flows, catching 3 regressions per release on average.",
      ],
    },
    {
      role: "Full-Stack Engineer",
      company: "Brightline",
      period: "2019 — 2022",
      location: "Remote",
      bullets: [
        "Built and owned a Node.js/PostgreSQL billing service processing $8M+ annually with 99.98% uptime.",
        "Shipped a React design-system migration across 120+ screens with zero downtime.",
        "Introduced CI caching and parallel jobs, reducing average build time from 14 to 6 minutes.",
      ],
    },
  ],
  projects: [
    {
      name: "JobPilot",
      tech: "Next.js · TypeScript · Playwright",
      summary:
        "An automation dashboard that scrapes hiring posts, extracts roles with an LLM, tailors resumes, and tracks applications.",
      bullets: [
        "Built a modular Next.js dashboard with typed data contracts and accessible components.",
        "Implemented deterministic demo data and a component-driven design system.",
      ],
    },
    {
      name: "Pulse",
      tech: "React · Node.js · PostgreSQL",
      summary:
        "A lightweight uptime and incident tracker for small engineering teams.",
      bullets: [
        "Designed the event ingestion API and on-call notification pipeline.",
        "Reduced query latency by 70% with composite indexes and caching.",
      ],
    },
  ],
  education: [
    {
      school: "University of California, Berkeley",
      degree: "B.S. Computer Science",
      period: "2015 — 2019",
    },
  ],
  certifications: ["AWS Certified Solutions Architect — Associate", "Certified Scrum Developer"],
};

export const systemStatus: SystemStatus = {
  linkedin: "connected",
  gmail: "connected",
  ai: "operational",
  database: "ok",
  lastCheckedAt: new Date(NOW.getTime() - 2 * 60_000).toISOString(),
  version: "1.0.0",
  uptimeSeconds: 8_421,
};

const emailsSent = applications.filter((a) => a.status !== "failed").length;
const tailoredResumes = applications.filter((a) => a.tailored).length;
const replies = applications.filter((a) =>
  ["replied", "interview", "offer", "rejected"].includes(a.status),
).length;
const interviews = applications.filter((a) =>
  ["interview", "offer"].includes(a.status),
).length;
const offers = applications.filter((a) => a.status === "offer").length;
const failed = applications.filter((a) => a.status === "failed").length;

export const stats: DashboardStats = {
  totalApplications: applications.length,
  emailsSent,
  tailoredResumes,
  replies,
  interviews,
  offers,
  failed,
  replyRate: Math.round((replies / emailsSent) * 1000) / 10,
  tailoredRate: Math.round((tailoredResumes / emailsSent) * 1000) / 10,
  activeJobs: jobs.filter((j) => j.status !== "ignored").length,
  postsScanned: scrapeRuns.reduce((sum, run) => sum + run.postsFound, 0),
};

export function buildDailyVolume(days = 14): ChartPoint[] {
  const points: ChartPoint[] = [];
  for (let offset = days - 1; offset >= 0; offset--) {
    const start = new Date(NOW.getTime() - offset * DAY);
    start.setUTCHours(0, 0, 0, 0);
    const end = new Date(start.getTime() + DAY);
    const sent = applications.filter((a) => {
      const t = +new Date(a.sentAt);
      return a.status !== "failed" && t >= +start && t < +end;
    }).length;
    const repliesInDay = applications.filter((a) => {
      if (!a.repliedAt) return false;
      const t = +new Date(a.repliedAt);
      return t >= +start && t < +end;
    }).length;
    points.push({
      date: start.toISOString(),
      label: start.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        timeZone: "UTC",
      }),
      sent,
      replies: repliesInDay,
    });
  }
  return points;
}

export const dailyVolume = buildDailyVolume(14);

const openedCumulative = applications.filter((a) =>
  ["opened", "replied", "interview", "offer", "rejected"].includes(a.status),
).length;

export const funnel: FunnelStage[] = [
  { label: "Delivered", value: emailsSent, color: "#6366f1" },
  { label: "Opened", value: openedCumulative, color: "#06b6d4" },
  { label: "Replied", value: replies, color: "#10b981" },
  { label: "Interview", value: interviews, color: "#f59e0b" },
  { label: "Offer", value: offers, color: "#8b5cf6" },
];

export const topCompanies = Array.from(
  applications.reduce((map, app) => {
    map.set(app.company, (map.get(app.company) ?? 0) + 1);
    return map;
  }, new Map<string, number>()),
)
  .map(([name, count]) => ({
    name,
    count,
    color: COMPANIES.find((c) => c.name === name)?.color ?? "#6366f1",
  }))
  .sort((a, b) => b.count - a.count)
  .slice(0, 6);

export const topSkills = Array.from(
  jobs.reduce((map, job) => {
    job.skills.forEach((skill) => map.set(skill, (map.get(skill) ?? 0) + 1));
    return map;
  }, new Map<string, number>()),
)
  .map(([name, count]) => ({ name, count }))
  .sort((a, b) => b.count - a.count)
  .slice(0, 6);

const sentActivities: Activity[] = applications.slice(0, 4).map((app, index) => ({
  id: `act-sent-${index}`,
  type: "sent",
  title: `Tailored resume sent to ${app.company}`,
  description: `${app.jobTitle} · ${app.recruiterEmail}`,
  at: app.sentAt,
  applicationId: app.id,
}));

const replyActivities: Activity[] = applications
  .filter((app) => app.repliedAt)
  .slice(0, 3)
  .map((app, index) => ({
    id: `act-reply-${index}`,
    type: "reply",
    title: `${app.recruiterName} replied`,
    description: `${app.company} · ${app.jobTitle}`,
    at: app.repliedAt!,
    applicationId: app.id,
  }));

const manualActivities: Activity[] = [
  {
    id: "act-scrape-1",
    type: "scrape",
    title: "Scrape completed",
    description: "react typescript remote · 24 posts kept, 21 jobs extracted",
    at: scrapeRuns[0].startedAt,
  },
  {
    id: "act-tailor-1",
    type: "tailor",
    title: "Resume tailored",
    description: "Custom summary and skills matched for Stripe",
    at: new Date(NOW.getTime() - 3 * 3_600_000).toISOString(),
  },
];

export const activities: Activity[] = [
  ...sentActivities,
  ...replyActivities,
  ...manualActivities,
].sort((a, b) => +new Date(b.at) - +new Date(a.at));

export function getApplicationById(id: string) {
  return applications.find((app) => app.id === id);
}

export function getStatusCounts() {
  return applications.reduce(
    (acc, app) => {
      acc[app.status] = (acc[app.status] ?? 0) + 1;
      return acc;
    },
    {} as Record<ApplicationStatus, number>,
  );
}
