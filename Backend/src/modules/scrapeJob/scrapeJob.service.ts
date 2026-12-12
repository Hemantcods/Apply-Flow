import { AppError } from "../../utils/AppError";
import { env } from "../../config/env";
import { isWithinHours, parseLinkedInTime } from "../../utils/linkedin";
import { JobModel } from "../job/job.model";
import { RawPostModel } from "../linkedIn/rawpost.model";
import { containsEmail, processPosts, ExtractedJob } from "../linkedIn/processor";
import { scrapeLinkedInPosts } from "../linkedIn/scraper";
import { ScrapeJob, ScrapeJobDocument, ScrapeJobModel } from "./scrapeJob.model";

const running = new Set<string>();
const cancelFlags = new Set<string>();

export interface CreateScrapeJobInput {
  query: string;
  maxPosts?: number;
  postedWithinHours?: number;
  requireEmail?: boolean;
  autoProcess?: boolean;
  idempotencyKey?: string | null;
}

const ACTIVE_STATUSES: ScrapeJob["status"][] = [
  "queued",
  "scraping",
  "filtering",
  "extracting",
];

export async function findActiveScrapeJob(): Promise<ScrapeJobDocument | null> {
  return ScrapeJobModel.findOne({ status: { $in: ACTIVE_STATUSES } }).sort({
    createdAt: -1,
  });
}

export async function createScrapeJob(
  input: CreateScrapeJobInput,
): Promise<ScrapeJobDocument> {
  const query = (input.query || "").trim();
  if (!query) {
    throw new AppError("query is required", 400, "VALIDATION_ERROR", [
      { field: "query", issue: "required" },
    ]);
  }

  if (input.idempotencyKey) {
    const existing = await ScrapeJobModel.findOne({
      idempotencyKey: input.idempotencyKey,
      createdAt: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) },
    });
    if (existing) return existing;
  }

  const active = await findActiveScrapeJob();
  if (active) {
    throw new AppError(
      "A scrape is already running",
      409,
      "ALREADY_RUNNING",
      [{ field: "scrapeJobId", issue: String(active._id) }],
    );
  }

  const maxPosts = clamp(input.maxPosts ?? 25, 1, 100);
  const allowedHours = [1, 24, 168];
  const postedWithinHours = allowedHours.includes(input.postedWithinHours ?? 24)
    ? (input.postedWithinHours as number)
    : 24;

  const job = await ScrapeJobModel.create({
    query,
    status: "queued",
    stage: "scrape",
    progress: 0,
    options: {
      maxPosts,
      postedWithinHours,
      requireEmail: input.requireEmail ?? true,
      autoProcess: input.autoProcess ?? true,
    },
    idempotencyKey: input.idempotencyKey ?? null,
  });

  void runScrapeJob(String(job._id)).catch((error) => {
    console.error("Scrape job crashed", error);
  });

  return job;
}

export async function getScrapeJob(id: string): Promise<ScrapeJobDocument> {
  const job = await ScrapeJobModel.findById(id);
  if (!job) throw new AppError("Scrape job not found", 404, "NOT_FOUND");
  return job;
}

export async function cancelScrapeJob(id: string): Promise<ScrapeJobDocument> {
  const job = await getScrapeJob(id);
  cancelFlags.add(id);
  job.cancelRequested = true;

  if (!running.has(id)) {
    job.status = "cancelled";
    job.finishedAt = new Date();
  }
  await job.save();
  return job;
}

export async function retryScrapeJob(
  id: string,
  fromStage: "scrape" | "process",
): Promise<ScrapeJobDocument> {
  const job = await getScrapeJob(id);
  if (running.has(id)) {
    throw new AppError("Scrape job is still running", 409, "ALREADY_RUNNING");
  }

  cancelFlags.delete(id);

  if (fromStage === "process") {
    return startProcessingJob(job);
  }

  job.status = "queued";
  job.stage = "scrape";
  job.progress = 0;
  job.error = null;
  job.counts = {
    found: 0,
    kept: 0,
    withEmail: 0,
    processed: 0,
    jobsCreated: 0,
    failed: 0,
  } as ScrapeJobDocument["counts"];
  job.startedAt = null;
  job.finishedAt = null;
  job.durationMs = null;
  job.cancelRequested = false;
  await job.save();

  void runScrapeJob(id).catch((error) => console.error("Retry failed", error));
  return job;
}

async function startProcessingJob(
  job: ScrapeJobDocument,
): Promise<ScrapeJobDocument> {
  if (running.has(job._id.toString())) {
    throw new AppError("Scrape job is still running", 409, "ALREADY_RUNNING");
  }

  job.status = "extracting";
  job.stage = "extract";
  job.progress = 60;
  job.error = null;
  job.cancelRequested = false;
  await job.save();

  void processRawPosts(String(job._id), job.options?.postedWithinHours ?? 24).catch(
    (error) => console.error("Process job crashed", error),
  );
  return job;
}

export async function processScrapeJob(
  id: string,
  options: { onlyPending?: boolean; retryFailed?: boolean } = {},
): Promise<ScrapeJobDocument> {
  const job = await getScrapeJob(id);

  const statusFilter: Array<"pending" | "failed" | "completed"> =
    options.retryFailed
      ? ["pending", "failed"]
      : options.onlyPending === false
        ? ["pending", "failed", "completed"]
        : ["pending", "failed"];

  const count = await RawPostModel.countDocuments({
    scrapeJobId: id,
    processingStatus: { $in: statusFilter },
  });

  if (!count) {
    throw new AppError(
      "No raw posts are available to process",
      422,
      "UNPROCESSABLE",
    );
  }

  return startProcessingJob(job);
}

// ---------------------------------------------------------------------------
// Worker
// ---------------------------------------------------------------------------

async function runScrapeJob(id: string): Promise<void> {
  if (running.has(id)) return;
  running.add(id);

  const startedAt = new Date();
  try {
    const job = await ScrapeJobModel.findById(id);
    if (!job) return;

    if (!env.ENABLE_SCRAPER) {
      throw new Error("Scraping is disabled (ENABLE_SCRAPER=false)");
    }

    job.status = "scraping";
    job.stage = "scrape";
    job.progress = 5;
    job.startedAt = startedAt;
    job.finishedAt = null;
    job.error = null;
    await job.save();

    const posts = await scrapeLinkedInPosts(job.query);

    if (isCancelled(id)) {
      await finishCancelled(id, startedAt);
      return;
    }

    job.counts.found = posts.length;
    job.progress = 45;
    job.status = "filtering";
    job.stage = "filter";
    await job.save();

    const maxPosts = job.options?.maxPosts ?? 25;
    const postedWithinHours = job.options?.postedWithinHours ?? 24;
    const requireEmail = job.options?.requireEmail ?? true;

    const seen = new Set<string>();
    const kept = posts
      .filter((post) => isWithinHours(post.postedTime, postedWithinHours))
      .filter((post) => (requireEmail ? containsEmail(post.content) : true))
      .filter((post) => {
        const key = post.postUrl || `${post.author}-${post.content.slice(0, 80)}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .slice(0, maxPosts);

    const rawDocs = [];
    for (let index = 0; index < kept.length; index++) {
      const post = kept[index];
      const postUrl =
        post.postUrl || `urn:scrape:${id}:${index}:${Date.now()}`;
      const postedAt = parseLinkedInTime(post.postedTime) ?? new Date();

      const doc = await RawPostModel.findOneAndUpdate(
        { postUrl },
        {
          $setOnInsert: {
            scrapeJobId: id,
            postUrl,
            content: post.content,
            authorName: post.author || null,
            postedAt,
            scrapedAt: new Date(),
            processingStatus: "pending",
          },
        },
        { upsert: true, new: true, setDefaultsOnInsert: true },
      );

      if (doc) rawDocs.push(doc);
    }

    job.counts.kept = rawDocs.length;
    job.counts.withEmail = rawDocs.length;
    job.progress = 60;
    await job.save();

    if (isCancelled(id)) {
      await finishCancelled(id, startedAt);
      return;
    }

    if (!job.options?.autoProcess) {
      job.status = "ready_for_review";
      job.stage = "extract";
      job.progress = 60;
      job.finishedAt = new Date();
      job.durationMs = Date.now() - startedAt.getTime();
      await job.save();
      return;
    }

    job.status = "extracting";
    job.stage = "extract";
    job.progress = 65;
    await job.save();

    await extractIntoJobs(id, rawDocs, startedAt);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unknown scraping error";
    const friendly = /login|sign in|auth|checkpoint/i.test(message)
      ? `LINKEDIN_SESSION_EXPIRED: ${message}`
      : message;

    await ScrapeJobModel.findByIdAndUpdate(id, {
      status: "failed",
      error: friendly,
      finishedAt: new Date(),
      durationMs: Date.now() - startedAt.getTime(),
    });
  } finally {
    running.delete(id);
    cancelFlags.delete(id);
  }
}

async function processRawPosts(
  id: string,
  _postedWithinHours: number,
): Promise<void> {
  if (running.has(id)) return;
  running.add(id);
  const startedAt = new Date();

  try {
    const job = await ScrapeJobModel.findById(id);
    if (!job) return;

    const rawDocs = await RawPostModel.find({
      scrapeJobId: id,
      processingStatus: { $in: ["pending", "failed"] },
    });

    if (!rawDocs.length) {
      await ScrapeJobModel.findByIdAndUpdate(id, {
        status: "completed",
        progress: 100,
        finishedAt: new Date(),
        durationMs: Date.now() - startedAt.getTime(),
      });
      return;
    }

    await extractIntoJobs(id, rawDocs, startedAt);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Processing failed";
    await ScrapeJobModel.findByIdAndUpdate(id, {
      status: "failed",
      error: message,
      finishedAt: new Date(),
      durationMs: Date.now() - startedAt.getTime(),
    });
  } finally {
    running.delete(id);
    cancelFlags.delete(id);
  }
}

async function extractIntoJobs(
  id: string,
  rawDocs: any[],
  startedAt: Date,
): Promise<void> {
  const total = Math.max(rawDocs.length, 1);
  let processed = 0;
  let jobsCreated = 0;

  await processPosts(rawDocs, {
    shouldCancel: () => isCancelled(id),
    onPostProcessed: async (post, job) => {
      processed += 1;

      if (job) {
        const created = await upsertExtractedJob(job);
        if (created) jobsCreated += 1;
      }

      await RawPostModel.updateOne(
        { _id: (post as any)._id },
        { processingStatus: "completed", llmError: null },
      );

      const progress = Math.min(98, 65 + Math.round((processed / total) * 30));
      await ScrapeJobModel.updateOne(
        { _id: id },
        {
          $set: {
            progress,
            "counts.processed": processed,
            "counts.jobsCreated": jobsCreated,
          },
        },
      );
    },
  });

  if (isCancelled(id)) {
    await finishCancelled(id, startedAt);
    return;
  }

  await ScrapeJobModel.findByIdAndUpdate(id, {
    status: "completed",
    stage: "extract",
    progress: 100,
    finishedAt: new Date(),
    durationMs: Date.now() - startedAt.getTime(),
    "counts.processed": processed,
    "counts.jobsCreated": jobsCreated,
  });
}

async function upsertExtractedJob(job: ExtractedJob): Promise<boolean> {
  const result = await JobModel.updateOne(
    { postUrl: job.postUrl },
    {
      $set: {
        title: job.title,
        companyName: job.companyName,
        recruiterName: job.recruiterName,
        recruiterEmail: job.recruiterEmail,
        linkedinProfile: job.linkedinProfile,
        location: job.location,
        employmentType: job.employmentType,
        experienceRequired: job.experienceRequired,
        skills: job.skills,
        jobSummary: job.jobSummary,
        postedAt: job.postedAt ?? new Date(),
        scrapeJobId: job.scrapeJobId,
        source: "linkedin",
      },
      $setOnInsert: { status: "new" },
    },
    { upsert: true, setDefaultsOnInsert: true },
  );

  return result.upsertedCount > 0;
}

function isCancelled(id: string): boolean {
  return cancelFlags.has(id);
}

async function finishCancelled(id: string, startedAt: Date): Promise<void> {
  await ScrapeJobModel.findByIdAndUpdate(id, {
    status: "cancelled",
    finishedAt: new Date(),
    durationMs: Date.now() - startedAt.getTime(),
  });
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, Math.round(value)));
}

export async function recoverInterruptedScrapeJobs(): Promise<number> {
  const result = await ScrapeJobModel.updateMany(
    { status: { $in: ACTIVE_STATUSES } },
    {
      $set: {
        status: "failed",
        error: "Interrupted by server restart",
        finishedAt: new Date(),
      },
    },
  );
  return result.modifiedCount;
}
