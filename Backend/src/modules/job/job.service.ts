import { Request } from "express";
import { AppError } from "../../utils/AppError";
import { parseBoolean, parseString, parseDate } from "../../utils/http";
import { JobModel } from "./job.model";
import { RawPostModel } from "../linkedIn/rawpost.model";
import { processPosts } from "../linkedIn/processor";
import { jobToDto } from "../../utils/dto";

export function buildJobFilter(req: Request): Record<string, unknown> {
  const filter: Record<string, unknown> = {};
  const and: Record<string, unknown>[] = [];

  const q = parseString(req.query.q);
  if (q) {
    const regex = { $regex: escapeRegex(q), $options: "i" };
    and.push({
      $or: [
        { title: regex },
        { companyName: regex },
        { recruiterName: regex },
        { skills: regex },
      ],
    });
  }

  const company = parseString(req.query.company);
  if (company) filter.companyName = { $regex: escapeRegex(company), $options: "i" };

  const employmentType = parseString(req.query.employmentType);
  if (employmentType) filter.employmentType = employmentType;

  const status = parseString(req.query.status);
  if (status) filter.status = status;

  const scrapeJobId = parseString(req.query.scrapeJobId);
  if (scrapeJobId) filter.scrapeJobId = scrapeJobId;

  const hasEmail = parseBoolean(req.query.hasEmail);
  if (hasEmail === true) {
    filter.recruiterEmail = { $nin: [null, ""] };
  } else if (hasEmail === false) {
    filter.recruiterEmail = { $in: [null, ""] };
  }

  const from = parseDate(req.query.from);
  const to = parseDate(req.query.to);
  if (from || to) {
    const range: Record<string, Date> = {};
    if (from) range.$gte = from;
    if (to) range.$lte = to;
    filter.postedAt = range;
  }

  if (and.length) filter.$and = and;
  return filter;
}

export async function getJobStats() {
  const [total, withEmail, applied, isNew, shortlisted, ignored, scrapeJobIds] =
    await Promise.all([
      JobModel.countDocuments({}),
      JobModel.countDocuments({ recruiterEmail: { $nin: [null, ""] } }),
      JobModel.countDocuments({ status: "applied" }),
      JobModel.countDocuments({ status: "new" }),
      JobModel.countDocuments({ status: "shortlisted" }),
      JobModel.countDocuments({ status: "ignored" }),
      JobModel.distinct("scrapeJobId"),
    ]);

  return {
    total,
    withEmail,
    applied,
    new: isNew,
    shortlisted,
    ignored,
    scrapeJobs: scrapeJobIds.length,
  };
}

export async function reprocessJob(id: string) {
  const job = await JobModel.findById(id);
  if (!job) throw new AppError("Job not found", 404, "NOT_FOUND");

  const rawPost = await RawPostModel.findOne({ postUrl: job.postUrl });
  if (!rawPost) {
    throw new AppError(
      "The original post for this job is no longer stored",
      422,
      "UNPROCESSABLE",
    );
  }

  const [extracted] = await processPosts([rawPost]);
  if (!extracted) {
    throw new AppError(
      "The post could not be extracted into a job",
      422,
      "UNPROCESSABLE",
    );
  }

  job.title = extracted.title;
  job.companyName = extracted.companyName;
  job.recruiterName = extracted.recruiterName;
  job.recruiterEmail = extracted.recruiterEmail;
  job.linkedinProfile = extracted.linkedinProfile;
  job.location = extracted.location;
  job.employmentType = extracted.employmentType;
  job.experienceRequired = extracted.experienceRequired;
  job.skills = extracted.skills;
  job.jobSummary = extracted.jobSummary;
  if (extracted.postedAt) job.postedAt = extracted.postedAt;
  await job.save();

  return jobToDto(job);
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
