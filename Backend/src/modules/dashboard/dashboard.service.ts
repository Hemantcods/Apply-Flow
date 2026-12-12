import { ApplicationModel } from "../application/application.model";
import { JobModel } from "../job/job.model";
import { ScrapeJobModel } from "../scrapeJob/scrapeJob.model";
import { TailoredResumeModel } from "../resume/tailoredResume.model";
import { companyColor } from "../../utils/dto";
import { buildSystemStatus } from "../system/system.service";

type ApplicationStatus =
  | "sent"
  | "opened"
  | "replied"
  | "interview"
  | "offer"
  | "rejected"
  | "failed";

const SENT_STATUSES: ApplicationStatus[] = [
  "sent",
  "opened",
  "replied",
  "interview",
  "offer",
  "rejected",
];
const OPENED_STATUSES: ApplicationStatus[] = [
  "opened",
  "replied",
  "interview",
  "offer",
  "rejected",
];
const REPLIED_STATUSES: ApplicationStatus[] = ["replied", "interview", "offer"];
const INTERVIEW_STATUSES: ApplicationStatus[] = ["interview", "offer"];

function dateRangeFilter(
  field: string,
  from?: Date,
  to?: Date,
): Record<string, unknown> | null {
  if (!from && !to) return null;
  const range: Record<string, Date> = {};
  if (from) range.$gte = from;
  if (to) range.$lte = to;
  return { [field]: range };
}

export async function buildStats(from?: Date, to?: Date) {
  const applicationFilter = dateRangeFilter("appliedAt", from, to) || {};
  const tailoredFilter = dateRangeFilter("createdAt", from, to) || {};

  const [
    totalApplications,
    failed,
    emailsSent,
    replies,
    interviews,
    offers,
    tailoredResumes,
    activeJobs,
    postsScanned,
  ] = await Promise.all([
    ApplicationModel.countDocuments(applicationFilter),
    ApplicationModel.countDocuments({ ...applicationFilter, status: "failed" }),
    ApplicationModel.countDocuments({
      ...applicationFilter,
      status: { $in: SENT_STATUSES },
    }),
    ApplicationModel.countDocuments({
      ...applicationFilter,
      status: { $in: REPLIED_STATUSES },
    }),
    ApplicationModel.countDocuments({
      ...applicationFilter,
      status: "interview",
    }),
    ApplicationModel.countDocuments({ ...applicationFilter, status: "offer" }),
    TailoredResumeModel.countDocuments(tailoredFilter),
    JobModel.countDocuments({ status: { $ne: "ignored" } }),
    sumPostsScanned(),
  ]);

  return {
    totalApplications,
    emailsSent,
    tailoredResumes,
    replies,
    interviews,
    offers,
    failed,
    replyRate: emailsSent ? round1((replies / emailsSent) * 100) : 0,
    tailoredRate: emailsSent ? round1((tailoredResumes / emailsSent) * 100) : 0,
    activeJobs,
    postsScanned,
  };
}

export async function buildFunnel(from?: Date, to?: Date) {
  const applicationFilter = dateRangeFilter("appliedAt", from, to) || {};

  const [delivered, opened, replied, interview, offer] = await Promise.all([
    ApplicationModel.countDocuments({
      ...applicationFilter,
      status: { $in: SENT_STATUSES },
    }),
    ApplicationModel.countDocuments({
      ...applicationFilter,
      status: { $in: OPENED_STATUSES },
    }),
    ApplicationModel.countDocuments({
      ...applicationFilter,
      status: { $in: REPLIED_STATUSES },
    }),
    ApplicationModel.countDocuments({
      ...applicationFilter,
      status: { $in: INTERVIEW_STATUSES },
    }),
    ApplicationModel.countDocuments({ ...applicationFilter, status: "offer" }),
  ]);

  return [
    { label: "Delivered", value: delivered, color: "#6366f1" },
    { label: "Opened", value: opened, color: "#8b5cf6" },
    { label: "Replied", value: replied, color: "#0ea5e9" },
    { label: "Interview", value: interview, color: "#f59e0b" },
    { label: "Offer", value: offer, color: "#10b981" },
  ];
}

export async function buildTimeseries(days: number) {
  const safeDays = Math.min(90, Math.max(1, Math.round(days)));
  const start = new Date();
  start.setUTCHours(0, 0, 0, 0);
  start.setUTCDate(start.getUTCDate() - (safeDays - 1));

  const applications = await ApplicationModel.find({
    appliedAt: { $gte: start },
  }).select("appliedAt repliedAt status");

  const sentByDay = new Map<string, number>();
  const repliesByDay = new Map<string, number>();

  for (const application of applications) {
    const sentKey = dayKey(application.appliedAt);
    if (sentKey) sentByDay.set(sentKey, (sentByDay.get(sentKey) || 0) + 1);

    const replyKey = application.repliedAt
      ? dayKey(application.repliedAt)
      : null;
    if (replyKey) {
      repliesByDay.set(replyKey, (repliesByDay.get(replyKey) || 0) + 1);
    }
  }

  const points = [];
  for (let index = 0; index < safeDays; index += 1) {
    const date = new Date(start);
    date.setUTCDate(start.getUTCDate() + index);
    const key = dayKey(date) || "";
    points.push({
      date: date.toISOString(),
      label: date.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        timeZone: "UTC",
      }),
      sent: sentByDay.get(key) || 0,
      replies: repliesByDay.get(key) || 0,
    });
  }

  return points;
}

export async function buildActivity(limit: number) {
  const safeLimit = Math.min(50, Math.max(1, Math.round(limit)));
  const [applications, tailoredResumes, scrapeJobs] = await Promise.all([
    ApplicationModel.find()
      .sort({ appliedAt: -1 })
      .limit(safeLimit * 2)
      .select(
        "jobTitle company recruiterEmail status appliedAt repliedAt tailoredResumePath",
      ),
    TailoredResumeModel.find()
      .sort({ createdAt: -1 })
      .limit(safeLimit)
      .select("jobTitle company applicationId createdAt"),
    ScrapeJobModel.find()
      .sort({ createdAt: -1 })
      .limit(safeLimit)
      .select("query counts createdAt"),
  ]);

  const events: {
    id: string;
    type: "sent" | "reply" | "interview" | "tailor" | "scrape";
    title: string;
    description: string;
    at: string;
    applicationId?: string;
  }[] = [];

  for (const application of applications) {
    const company = application.company || "a company";
    const description = [
      application.jobTitle,
      application.recruiterEmail,
    ]
      .filter(Boolean)
      .join(" · ");

    events.push({
      id: `app:${String(application._id)}:sent`,
      type: "sent",
      title: `Application sent to ${company}`,
      description,
      at: (application.appliedAt || application.createdAt || new Date()).toISOString(),
      applicationId: String(application._id),
    });

    if (application.repliedAt) {
      const interview =
        application.status === "interview" || application.status === "offer";
      events.push({
        id: `app:${String(application._id)}:reply`,
        type: interview ? "interview" : "reply",
        title: interview
          ? `Interview stage with ${company}`
          : `Reply received from ${company}`,
        description,
        at: application.repliedAt.toISOString(),
        applicationId: String(application._id),
      });
    }
  }

  for (const resume of tailoredResumes) {
    events.push({
      id: `resume:${String(resume._id)}`,
      type: "tailor",
      title: `Tailored resume for ${resume.company || "a job"}`,
      description: resume.jobTitle || "",
      at: (resume.createdAt || new Date()).toISOString(),
      applicationId: resume.applicationId
        ? String(resume.applicationId)
        : undefined,
    });
  }

  for (const scrape of scrapeJobs) {
    events.push({
      id: `scrape:${String(scrape._id)}`,
      type: "scrape",
      title: `Scraped "${scrape.query}"`,
      description: `${scrape.counts?.jobsCreated || 0} jobs from ${
        scrape.counts?.found || 0
      } posts`,
      at: (scrape.createdAt || new Date()).toISOString(),
    });
  }

  return events
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, safeLimit);
}

export async function topCompanies(limit: number) {
  const safeLimit = Math.min(20, Math.max(1, Math.round(limit)));
  const rows = await ApplicationModel.aggregate<{
    _id: string;
    count: number;
  }>([
    { $match: { status: { $ne: "failed" }, company: { $nin: [null, ""] } } },
    { $group: { _id: "$company", count: { $sum: 1 } } },
    { $sort: { count: -1, _id: 1 } },
    { $limit: safeLimit },
  ]);

  return rows.map((row) => ({
    name: row._id,
    count: row.count,
    color: companyColor(row._id),
  }));
}

export async function buildSummary() {
  const [stats, system] = await Promise.all([
    buildStats(),
    Promise.resolve(buildSystemStatus()),
  ]);

  return {
    stats,
    system,
    pipeline: {
      postsScanned: stats.postsScanned,
      activeJobs: stats.activeJobs,
      tailoredResumes: stats.tailoredResumes,
      emailsSent: stats.emailsSent,
      replies: stats.replies,
    },
  };
}

async function sumPostsScanned(): Promise<number> {
  const rows = await ScrapeJobModel.aggregate<{ total: number }>([
    { $group: { _id: null, total: { $sum: "$counts.found" } } },
  ]);
  return rows[0]?.total || 0;
}

function dayKey(value: Date | null | undefined): string | null {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString().slice(0, 10);
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}
