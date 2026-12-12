import fs from "fs";
import path from "path";
import { AppError } from "../../utils/AppError";
import { generateJson } from "../../ai/ai";
import { ApplicationPrompt } from "../../ai/prompt";
import { ApplicationHighlight } from "../resume/types";
import { createTailoredResume } from "../resume/parser";
import { TailoredResumeModel } from "../resume/tailoredResume.model";
import { JobModel } from "../job/job.model";
import { CandidateModel } from "../candidate/candidate.model";
import { getSettings } from "../system/settings.model";
import {
  ApplicationBatchModel,
  ApplicationModel,
} from "./application.model";
import { buildApplicationEmail, sendEmail } from "./mailer";
import { normaliseJobIds } from "../../utils/ids";
import { batchToDto } from "../../utils/dto";

const running = new Set<string>();
const cancelFlags = new Set<string>();

export interface CreateBatchInput {
  jobIds: unknown;
  options?: {
    dryRun?: boolean;
    maxApplications?: number;
    skipExisting?: boolean;
    tailorResume?: boolean;
  };
  idempotencyKey?: string | null;
}

export async function createApplicationBatch(input: CreateBatchInput) {
  const jobIds = normaliseJobIds(input.jobIds);

  if (input.idempotencyKey) {
    const existing = await ApplicationBatchModel.findOne({
      idempotencyKey: input.idempotencyKey,
      createdAt: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) },
    });
    if (existing) return existing;
  }

  const active = await ApplicationBatchModel.findOne({
    status: { $in: ["pending", "processing"] },
  });
  if (active) {
    throw new AppError(
      "Another application batch is already running",
      409,
      "ALREADY_RUNNING",
    );
  }

  const candidate = await CandidateModel.findOne().sort({ createdAt: 1 });
  if (!candidate) {
    throw new AppError(
      "No candidate profile exists yet",
      422,
      "RESUME_MISSING",
    );
  }

  const resumePath = resolveResumePath(candidate.resumeFilePath);
  if (!resumePath) {
    throw new AppError(
      "The candidate has no base resume. Upload a .docx first.",
      422,
      "RESUME_MISSING",
    );
  }

  const jobs = await JobModel.find({ _id: { $in: jobIds } });
  if (jobs.length !== jobIds.length) {
    const found = new Set(jobs.map((job) => String(job._id)));
    const missing = jobIds.filter((id) => !found.has(id));
    throw new AppError(
      "One or more jobs were not found",
      422,
      "UNPROCESSABLE",
      missing.map((id) => ({ field: "jobIds", issue: id })),
    );
  }

  const withoutEmail = jobs.filter((job) => !job.recruiterEmail);
  if (withoutEmail.length) {
    throw new AppError(
      "Every job needs a recruiter email before it can be applied to",
      422,
      "RECRUITER_EMAIL_MISSING",
      withoutEmail.map((job) => ({
        field: "jobIds",
        issue: `${String(job._id)} has no recruiter email`,
      })),
    );
  }

  const settings = await getSettings();
  const options = input.options || {};
  const maxApplications = clamp(
    options.maxApplications ?? settings.maxApplications ?? 10,
    1,
    100,
  );

  if (jobIds.length > maxApplications) {
    throw new AppError(
      `This batch has ${jobIds.length} jobs but maxApplications is ${maxApplications}`,
      422,
      "UNPROCESSABLE",
      [{ field: "maxApplications", issue: `maximum ${maxApplications}` }],
    );
  }

  const dryRun = options.dryRun ?? settings.dryRunDefault ?? true;
  const dailyCap = settings.dailyCap ?? 25;

  if (!dryRun) {
    const sentToday = await countLiveSendsToday();
    if (sentToday >= dailyCap) {
      throw new AppError(
        `Daily cap of ${dailyCap} applications has been reached`,
        429,
        "DAILY_CAP_REACHED",
      );
    }
    if (sentToday + jobIds.length > dailyCap) {
      throw new AppError(
        `Only ${dailyCap - sentToday} application(s) remain under the daily cap`,
        422,
        "UNPROCESSABLE",
        [{ field: "dailyCap", issue: `remaining ${dailyCap - sentToday}` }],
      );
    }
  }

  const batch = await ApplicationBatchModel.create({
    candidateId: candidate._id,
    jobIds,
    totalJobs: jobIds.length,
    mode: dryRun ? "dry_run" : "live",
    status: "pending",
    options: {
      dryRun,
      maxApplications,
      skipExisting: options.skipExisting ?? true,
      tailorResume: options.tailorResume ?? true,
    },
    counts: { processed: 0, sent: 0, failed: 0, skipped: 0 },
    progress: 0,
    startedAt: new Date(),
    idempotencyKey: input.idempotencyKey ?? null,
  });

  void processBatch(String(batch._id)).catch((error) => {
    console.error("Application batch crashed", error);
  });

  return batch;
}

export async function getBatchOrThrow(id: string) {
  const batch = await ApplicationBatchModel.findById(id);
  if (!batch) throw new AppError("Application batch not found", 404, "NOT_FOUND");
  return batch;
}

export async function cancelBatch(id: string) {
  const batch = await getBatchOrThrow(id);
  cancelFlags.add(id);
  batch.cancelRequested = true;
  if (!running.has(id)) {
    batch.status = "cancelled";
    batch.finishedAt = new Date();
  }
  await batch.save();
  return batch;
}

export async function processBatch(
  id: string,
  onlyJobIds?: string[],
): Promise<void> {
  if (running.has(id)) return;
  running.add(id);

  try {
    const batch = await getBatchOrThrow(id);
    if (batch.status === "completed" || batch.status === "cancelled") return;

    const candidate = await CandidateModel.findById(batch.candidateId);
    if (!candidate) {
      throw new Error("Candidate no longer exists");
    }

    const filter = onlyJobIds?.length
      ? { _id: { $in: onlyJobIds } }
      : { _id: { $in: batch.jobIds } };
    const jobs = await JobModel.find(filter);

    batch.status = "processing";
    batch.startedAt = batch.startedAt || new Date();
    batch.finishedAt = null;
    await batch.save();

    let processed = batch.counts?.processed || 0;
    let sent = batch.counts?.sent || 0;
    let failed = batch.counts?.failed || 0;
    let skipped = batch.counts?.skipped || 0;
    const total = Math.max(batch.totalJobs || jobs.length, 1);

    for (const job of jobs) {
      if (cancelFlags.has(id) || batch.cancelRequested) break;

      const existing = await ApplicationModel.findOne({
        candidateId: candidate._id,
        jobId: job._id,
        status: { $ne: "failed" },
      });

      if (existing && batch.options?.skipExisting !== false) {
        skipped += 1;
        processed += 1;
        await saveProgress(id, { processed, sent, failed, skipped }, total);
        continue;
      }

      try {
        await processSingleApplication(batch, candidate, job);
        sent += 1;
      } catch (error) {
        failed += 1;
        console.error(`Application failed for job ${String(job._id)}`, error);
      }

      processed += 1;
      await saveProgress(id, { processed, sent, failed, skipped }, total);
    }

    const wasCancelled = cancelFlags.has(id) || batch.cancelRequested;
    batch.status = wasCancelled ? "cancelled" : "completed";
    batch.finishedAt = new Date();
    batch.counts = { processed, sent, failed, skipped } as typeof batch.counts;
    batch.progress = Math.min(
      100,
      Math.round(((processed + skipped) / total) * 100),
    );
    await batch.save();
  } catch (error) {
    const message = error instanceof Error ? error.message : "Batch failed";
    await ApplicationBatchModel.findByIdAndUpdate(id, {
      status: "failed",
      error: message,
      finishedAt: new Date(),
    });
  } finally {
    running.delete(id);
    cancelFlags.delete(id);
  }
}

async function processSingleApplication(
  batch: Awaited<ReturnType<typeof getBatchOrThrow>>,
  candidate: Awaited<ReturnType<typeof CandidateModel.findOne>> & object,
  job: Awaited<ReturnType<typeof JobModel.findOne>> & object,
): Promise<void> {
  const dryRun = batch.mode === "dry_run" || batch.options?.dryRun === true;
  const baseResume = resolveResumePath(candidate.resumeFilePath);
  if (!baseResume) {
    throw new Error("Base resume file is missing");
  }

  const prompt = ApplicationPrompt(candidate as any, job as any);
  const result = await generateJson<ApplicationHighlight>(prompt);
  const highlights = Array.isArray(result?.highlights) ? result.highlights : [];
  const enhancements = {
    summary: result?.resumeEnhancements?.summary || "",
    skills: result?.resumeEnhancements?.skills || {},
    project_bullets: result?.resumeEnhancements?.project_bullets || {},
  };

  let tailoredPath: string | null = null;
  if (batch.options?.tailorResume !== false) {
    tailoredPath = await createTailoredResume(baseResume, enhancements);
  }

  const matchedSkills = collectMatchedSkills(
    result,
    job.skills || [],
    candidate.skills || [],
  );

  const fileName = `${(candidate.name || "Candidate").replace(/\s+/g, "_")}_${(
    job.companyName || "Company"
  ).replace(/\s+/g, "_")}_Resume.docx`;

  const email = buildApplicationEmail(
    {
      name: candidate.name,
      email: candidate.email,
      phone: candidate.phone,
      linkedin: candidate.linkedin,
      location: candidate.location,
      experienceYears: candidate.experienceYears,
    },
    {
      title: job.title,
      companyName: job.companyName,
      recruiterName: job.recruiterName,
      location: job.location,
      postUrl: job.postUrl,
      skills: job.skills,
    },
    highlights,
  );

  const tailoredResume = tailoredPath
    ? await TailoredResumeModel.create({
        jobId: job._id,
        jobTitle: job.title || "",
        company: job.companyName || "",
        summary: enhancements.summary,
        matchedSkills,
        fileName,
        filePath: tailoredPath,
      })
    : null;

  try {
    if (!dryRun) {
      await sendEmail({
        to: job.recruiterEmail as string,
        subject: email.subject,
        text: email.text,
        html: email.html,
        attachmentPath: tailoredPath || baseResume,
        attachmentName: fileName,
      });
    }

    if (dryRun) {
      return;
    }

    const application = await ApplicationModel.create({
      batchId: batch._id,
      candidateId: candidate._id,
      jobId: job._id,
      resumeId: tailoredResume?._id ?? null,
      recruiterEmail: job.recruiterEmail as string,
      status: "sent",
      mode: "live",
      jobTitle: job.title || "",
      company: job.companyName || "",
      location: job.location || "",
      employmentType: job.employmentType || "",
      salary: job.salary || "",
      jobSummary: job.jobSummary || "",
      sourceUrl: job.postUrl || "",
      emailSubject: email.subject,
      emailBody: email.text,
      emailHtml: email.html,
      tailoredSummary: enhancements.summary,
      matchedSkills,
      tailoredResumePath: tailoredPath,
      appliedAt: new Date(),
    });

    if (tailoredResume) {
      tailoredResume.applicationId = application._id;
      await tailoredResume.save();
    }

    job.status = "applied";
    await job.save();
  } catch (error) {
    await ApplicationModel.create({
      batchId: batch._id,
      candidateId: candidate._id,
      jobId: job._id,
      resumeId: tailoredResume?._id ?? null,
      recruiterEmail: job.recruiterEmail as string,
      status: "failed",
      mode: dryRun ? "dry_run" : "live",
      jobTitle: job.title || "",
      company: job.companyName || "",
      location: job.location || "",
      employmentType: job.employmentType || "",
      salary: job.salary || "",
      jobSummary: job.jobSummary || "",
      sourceUrl: job.postUrl || "",
      emailSubject: email.subject,
      emailBody: email.text,
      emailHtml: email.html,
      tailoredSummary: enhancements.summary,
      matchedSkills,
      tailoredResumePath: tailoredPath,
      error: error instanceof Error ? error.message : "Unknown send error",
      appliedAt: new Date(),
    });
    throw error;
  }
}

export async function resendApplication(id: string, dryRun = false) {
  const application = await ApplicationModel.findById(id);
  if (!application) {
    throw new AppError("Application not found", 404, "NOT_FOUND");
  }

  const candidate = await CandidateModel.findById(application.candidateId);
  if (!candidate) {
    throw new AppError("The candidate profile no longer exists", 422, "UNPROCESSABLE");
  }

  const job = await JobModel.findById(application.jobId);
  const subject =
    application.emailSubject ||
    `Application: ${application.jobTitle || job?.title || "role"} at ${
      application.company || job?.companyName || "company"
    } — ${candidate.name}`;
  const text =
    application.emailBody ||
    "Please find my resume attached for your review.";
  const attachment =
    resolveResumePath(application.tailoredResumePath || candidate.resumeFilePath);

  if (!dryRun) {
    await sendEmail({
      to: application.recruiterEmail,
      subject,
      text,
      html: application.emailHtml || text.replace(/\n/g, "<br/>"),
      attachmentPath: attachment,
      attachmentName: `${(candidate.name || "Candidate").replace(/\s+/g, "_")}_Resume.docx`,
    });

    if (application.status === "failed") {
      application.status = "sent";
    }
    application.error = null;
    application.appliedAt = new Date();
    await application.save();
  }

  return { applicationId: String(application._id), status: application.status };
}

export async function retryBatch(
  id: string,
  applicationIds?: string[],
) {
  const batch = await getBatchOrThrow(id);

  const filter: Record<string, unknown> = {
    batchId: batch._id,
    status: "failed",
  };
  if (applicationIds?.length) filter._id = { $in: applicationIds };

  const failedApplications = await ApplicationModel.find(filter);
  if (!failedApplications.length) {
    throw new AppError(
      "There are no failed applications to retry in this batch",
      422,
      "UNPROCESSABLE",
    );
  }

  const jobIds = failedApplications.map((application) =>
    String(application.jobId),
  );
  await ApplicationModel.deleteMany({
    _id: { $in: failedApplications.map((application) => application._id) },
  });

  const counts = batch.counts || { processed: 0, sent: 0, failed: 0, skipped: 0 };
  batch.counts = {
    processed: Math.max(0, (counts.processed || 0) - failedApplications.length),
    sent: counts.sent || 0,
    failed: Math.max(0, (counts.failed || 0) - failedApplications.length),
    skipped: counts.skipped || 0,
  } as typeof batch.counts;
  batch.status = "pending";
  batch.error = null;
  batch.finishedAt = null;
  await batch.save();

  void processBatch(id, jobIds).catch((error) =>
    console.error("Batch retry crashed", error),
  );

  return batch;
}

export async function recoverInterruptedBatches(): Promise<number> {
  const result = await ApplicationBatchModel.updateMany(
    { status: { $in: ["pending", "processing"] } },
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

export async function batchWithApplications(id: string) {
  const batch = await getBatchOrThrow(id);
  return batchToDto(batch);
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

async function saveProgress(
  id: string,
  counts: { processed: number; sent: number; failed: number; skipped: number },
  total: number,
): Promise<void> {
  const progress = Math.min(
    99,
    Math.round(((counts.processed + counts.skipped) / total) * 100),
  );
  await ApplicationBatchModel.updateOne(
    { _id: id },
    {
      $set: {
        counts,
        progress,
        completedJobs: counts.processed,
        failedJobs: counts.failed,
      },
    },
  );
}

function countLiveSendsToday(): Promise<number> {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  return ApplicationModel.countDocuments({
    appliedAt: { $gte: start },
    status: { $ne: "failed" },
    mode: "live",
  });
}

function resolveResumePath(storedPath: string | null | undefined): string | null {
  if (!storedPath) return null;
  const absolute = path.isAbsolute(storedPath)
    ? storedPath
    : path.resolve(process.cwd(), storedPath);
  return fs.existsSync(absolute) ? absolute : null;
}

function collectMatchedSkills(
  result: ApplicationHighlight,
  jobSkills: string[],
  candidateSkills: string[],
): string[] {
  const values = new Set<string>();
  for (const key of Object.keys(result?.resumeEnhancements?.skills || {})) {
    values.add(key.trim());
  }

  const candidateSet = new Set(candidateSkills.map((skill) => skill.toLowerCase()));
  for (const skill of jobSkills) {
    if (candidateSet.has(skill.toLowerCase())) values.add(skill.trim());
  }

  if (!values.size) {
    for (const skill of jobSkills.slice(0, 5)) values.add(skill.trim());
  }

  return Array.from(values).filter(Boolean).slice(0, 10);
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, Math.round(value)));
}
