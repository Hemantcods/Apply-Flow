import fs from "fs";
import path from "path";
import { randomUUID } from "crypto";
import mongoose from "mongoose";
import { chromium } from "playwright";
import { APP_VERSION, env } from "../../config/env";
import { AppError } from "../../utils/AppError";
import { generateJson } from "../../ai/ai";
import { applicationToDto } from "../../utils/dto";
import { sendTestEmail } from "../application/mailer";
import {
  ApplicationBatchModel,
  ApplicationModel,
} from "../application/application.model";
import { JobModel } from "../job/job.model";
import { RawPostModel } from "../linkedIn/rawpost.model";
import { ScrapeJobModel } from "../scrapeJob/scrapeJob.model";
import { TailoredResumeModel } from "../resume/tailoredResume.model";
import { getSettings } from "./settings.model";

export interface SystemStatus {
  linkedin: "connected" | "expired" | "missing";
  gmail: "connected" | "error";
  ai: "operational" | "degraded";
  database: "ok" | "error";
  lastCheckedAt: string;
  version: string;
  uptimeSeconds: number;
}

interface StoredCookie {
  name?: string;
  expires?: number;
}

let lastLinkedInCheck: string | null = null;

function stateFilePath(): string {
  return path.resolve(process.cwd(), env.LINKEDIN_STATE_FILE);
}

function readLinkedInCookie(): { exists: boolean; cookie: StoredCookie | null } {
  const file = stateFilePath();
  if (!fs.existsSync(file)) return { exists: false, cookie: null };

  try {
    const raw = JSON.parse(fs.readFileSync(file, "utf8")) as {
      cookies?: StoredCookie[];
    };
    const cookie =
      (raw.cookies || []).find((item) => item.name === "li_at") || null;
    return { exists: true, cookie };
  } catch {
    return { exists: true, cookie: null };
  }
}

export function checkLinkedInSession(): {
  connected: boolean;
  expiresAt: string | null;
  lastCheckedAt: string;
} {
  const { exists, cookie } = readLinkedInCookie();
  const nowSeconds = Math.floor(Date.now() / 1000);
  // `expires: -1` is a session cookie; treat it as valid while the file exists.
  const connected = Boolean(
    exists && cookie && (cookie.expires === -1 || (cookie.expires || 0) > nowSeconds),
  );
  const expiresAt =
    cookie && typeof cookie.expires === "number" && cookie.expires > 0
      ? new Date(cookie.expires * 1000).toISOString()
      : null;

  lastLinkedInCheck = new Date().toISOString();
  return { connected, expiresAt, lastCheckedAt: lastLinkedInCheck };
}

export function linkedInStatus(): "connected" | "expired" | "missing" {
  const { exists } = readLinkedInCookie();
  if (!exists) return "missing";
  return checkLinkedInSession().connected ? "connected" : "expired";
}

export function buildSystemStatus(): SystemStatus {
  const linkedin = linkedInStatus();
  const now = new Date().toISOString();

  return {
    linkedin,
    gmail:
      env.GMAIL_USER_ID && env.GMAIL_PASSWORD ? "connected" : "error",
    ai: env.GROQ_API_KEY ? "operational" : "degraded",
    database: mongoose.connection.readyState === 1 ? "ok" : "error",
    lastCheckedAt: lastLinkedInCheck || now,
    version: APP_VERSION,
    uptimeSeconds: Math.round(process.uptime()),
  };
}

export async function getPublicSettings() {
  const settings = await getSettings();
  return {
    dryRunDefault: settings.dryRunDefault,
    maxApplications: settings.maxApplications,
    dailyCap: settings.dailyCap,
    blockedDomains: settings.blockedDomains || [],
    senderEmail: settings.senderEmail || env.SENDER_EMAIL,
    llmProvider: settings.llmProvider || "groq",
    llmModel: settings.llmModel || env.LLM_MODEL,
    linkedinSession: checkLinkedInSession(),
  };
}

export async function updateSettings(patch: Record<string, unknown>) {
  const settings = await getSettings();

  if (typeof patch.dryRunDefault === "boolean") {
    settings.dryRunDefault = patch.dryRunDefault;
  }
  if (typeof patch.maxApplications === "number") {
    settings.maxApplications = clamp(patch.maxApplications, 1, 100);
  }
  if (typeof patch.dailyCap === "number") {
    settings.dailyCap = clamp(patch.dailyCap, 1, 1000);
  }
  if (Array.isArray(patch.blockedDomains)) {
    settings.blockedDomains = patch.blockedDomains
      .filter((item): item is string => typeof item === "string")
      .map((item) => item.trim().toLowerCase())
      .filter(Boolean);
  }
  if (typeof patch.senderEmail === "string") {
    settings.senderEmail = patch.senderEmail.trim();
  }
  if (typeof patch.llmProvider === "string") {
    settings.llmProvider = patch.llmProvider.trim();
  }
  if (typeof patch.llmModel === "string") {
    settings.llmModel = patch.llmModel.trim();
  }

  await settings.save();
  return getPublicSettings();
}

// ---------------------------------------------------------------------------
// LinkedIn session reconnection (browser assisted)
// ---------------------------------------------------------------------------

export type LinkedInLoginStatus = "queued" | "waiting" | "connected" | "failed";

interface LoginJob {
  id: string;
  status: LinkedInLoginStatus;
  error?: string;
  createdAt: string;
}

const loginJobs = new Map<string, LoginJob>();

export function startLinkedInLogin(): { id: string; status: LinkedInLoginStatus } {
  const existing = Array.from(loginJobs.values()).find(
    (job) => job.status === "queued" || job.status === "waiting",
  );
  if (existing) return { id: existing.id, status: existing.status };

  const job: LoginJob = {
    id: randomUUID(),
    status: "queued",
    createdAt: new Date().toISOString(),
  };
  loginJobs.set(job.id, job);

  void runLinkedInLogin(job).catch((error) => {
    job.status = "failed";
    job.error = error instanceof Error ? error.message : "Login failed";
  });

  return { id: job.id, status: job.status };
}

export function getLinkedInLogin(id: string): {
  id: string;
  status: LinkedInLoginStatus;
  error?: string;
} {
  const job = loginJobs.get(id);
  if (!job) {
    throw new AppError("LinkedIn login job not found", 404, "NOT_FOUND");
  }
  return { id: job.id, status: job.status, error: job.error };
}

async function runLinkedInLogin(job: LoginJob): Promise<void> {
  const file = stateFilePath();
  let browser: Awaited<ReturnType<typeof chromium.launch>> | null = null;

  try {
    job.status = "waiting";
    browser = await chromium.launch({ headless: false });
    const context = fs.existsSync(file)
      ? await browser.newContext({ storageState: file })
      : await browser.newContext();
    const page = await context.newPage();

    await page.goto("https://www.linkedin.com/login", {
      waitUntil: "domcontentloaded",
      timeout: 60000,
    });

    const deadline = Date.now() + 5 * 60 * 1000;
    while (Date.now() < deadline) {
      const cookies = await context.cookies("https://www.linkedin.com");
      const liAt = cookies.find((cookie) => cookie.name === "li_at");
      const url = page.url();
      const signedIn =
        Boolean(liAt) &&
        (url.includes("/feed") ||
          url.includes("/mynetwork") ||
          url.includes("/jobs") ||
          url.includes("/in/"));

      if (signedIn) {
        await context.storageState({ path: file });
        job.status = "connected";
        lastLinkedInCheck = new Date().toISOString();
        await browser.close();
        return;
      }

      await page.waitForTimeout(2000);
    }

    job.status = "failed";
    job.error = "Timed out waiting for LinkedIn login";
    await browser.close();
  } catch (error) {
    job.status = "failed";
    job.error = error instanceof Error ? error.message : "Login failed";
    if (browser) await browser.close().catch(() => undefined);
  }
}

export function deleteLinkedInSession(): void {
  const file = stateFilePath();
  if (fs.existsSync(file)) fs.rmSync(file, { force: true });
  lastLinkedInCheck = new Date().toISOString();
}

// ---------------------------------------------------------------------------
// Integrations
// ---------------------------------------------------------------------------

export async function gmailTest(to: string) {
  if (!isEmail(to)) {
    throw new AppError("A valid recipient email is required", 400, "VALIDATION_ERROR", [
      { field: "to", issue: "invalid email" },
    ]);
  }
  return sendTestEmail(to);
}

export async function llmTest(text?: string) {
  const started = Date.now();
  const sample =
    text?.trim() ||
    "Senior Frontend Engineer at Stripe. Contact ava.chen@stripe.com.";

  try {
    const result = await generateJson<{ ok?: boolean }>(
      `Extract nothing. Return exactly this JSON: {"ok": true}. Input: ${sample}`,
    );
    return {
      ok: result?.ok !== false,
      model: env.LLM_MODEL,
      latencyMs: Date.now() - started,
    };
  } catch (error) {
    throw new AppError(
      error instanceof Error
        ? `LLM request failed: ${error.message}`
        : "LLM request failed",
      503,
      "LLM_UNAVAILABLE",
    );
  }
}

// ---------------------------------------------------------------------------
// Export & reset
// ---------------------------------------------------------------------------

const CSV_HEADERS = [
  "id",
  "jobTitle",
  "company",
  "recruiterName",
  "recruiterEmail",
  "status",
  "sentAt",
  "repliedAt",
  "location",
  "employmentType",
  "salary",
  "sourceUrl",
  "error",
];

export async function exportApplicationsCsv(
  from?: Date,
  to?: Date,
): Promise<string> {
  const filter: Record<string, unknown> = {};
  if (from || to) {
    const range: Record<string, Date> = {};
    if (from) range.$gte = from;
    if (to) range.$lte = to;
    filter.appliedAt = range;
  }

  const applications = await ApplicationModel.find(filter)
    .populate("jobId")
    .sort({ appliedAt: -1 });

  const lines = [CSV_HEADERS.join(",")];
  for (const application of applications) {
    const dto = applicationToDto(application as unknown as Record<string, unknown>);
    const row = [
      dto.id,
      dto.jobTitle,
      dto.company,
      dto.recruiterName,
      dto.recruiterEmail,
      dto.status,
      dto.sentAt,
      dto.repliedAt || "",
      dto.location,
      dto.employmentType,
      dto.salary,
      dto.sourceUrl,
      dto.error || "",
    ];
    lines.push(row.map(csvCell).join(","));
  }

  return lines.join("\r\n");
}

export async function resetData() {
  const [applications, batches, jobs, rawPosts, scrapeJobs, tailoredResumes] =
    await Promise.all([
      ApplicationModel.deleteMany({}),
      ApplicationBatchModel.deleteMany({}),
      JobModel.deleteMany({}),
      RawPostModel.deleteMany({}),
      ScrapeJobModel.deleteMany({}),
      TailoredResumeModel.deleteMany({}),
    ]);

  // Remove generated tailored documents, keep the uploaded base resume.
  const generatedDir = path.resolve(process.cwd(), env.GENERATED_DIR);
  if (fs.existsSync(generatedDir)) {
    for (const entry of fs.readdirSync(generatedDir)) {
      if (entry.toLowerCase().endsWith(".docx")) {
        fs.rmSync(path.join(generatedDir, entry), { force: true });
      }
    }
  }

  return {
    applications: applications.deletedCount || 0,
    batches: batches.deletedCount || 0,
    jobs: jobs.deletedCount || 0,
    rawPosts: rawPosts.deletedCount || 0,
    scrapeJobs: scrapeJobs.deletedCount || 0,
    tailoredResumes: tailoredResumes.deletedCount || 0,
  };
}

function isEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function csvCell(value: unknown): string {
  const text = value == null ? "" : String(value);
  return `"${text.replace(/"/g, '""')}"`;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, Math.round(value)));
}
