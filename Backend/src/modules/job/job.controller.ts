import { Request, Response } from "express";
import { asyncHandler } from "../../utils/asyncHandler";
import { AppError } from "../../utils/AppError";
import {
  noContent,
  ok,
  paginated,
  parsePagination,
} from "../../utils/http";
import { assertObjectId } from "../../utils/ids";
import { jobToDto } from "../../utils/dto";
import { JobModel } from "./job.model";
import { buildJobFilter, getJobStats, reprocessJob } from "./job.service";

const SORTABLE = [
  "postedAt",
  "createdAt",
  "updatedAt",
  "title",
  "companyName",
  "status",
];

const JOB_STATUSES = ["new", "applied", "shortlisted", "ignored"];

export const ListJobs = asyncHandler(async (req: Request, res: Response) => {
  const pagination = parsePagination(req, SORTABLE, "postedAt");
  const filter = buildJobFilter(req);

  const [items, total] = await Promise.all([
    JobModel.find(filter)
      .sort(pagination.sort)
      .skip(pagination.skip)
      .limit(pagination.limit),
    JobModel.countDocuments(filter),
  ]);

  paginated(res, items.map(jobToDto), total, pagination);
});

export const GetJob = asyncHandler(async (req: Request, res: Response) => {
  assertObjectId(String(req.params.id), "id");
  const job = await JobModel.findById(String(req.params.id));
  if (!job) throw new AppError("Job not found", 404, "NOT_FOUND");
  ok(res, jobToDto(job));
});

export const UpdateJob = asyncHandler(async (req: Request, res: Response) => {
  assertObjectId(String(req.params.id), "id");
  const job = await JobModel.findById(String(req.params.id));
  if (!job) throw new AppError("Job not found", 404, "NOT_FOUND");

  const body = req.body || {};

  if (body.status !== undefined) {
    if (!JOB_STATUSES.includes(body.status)) {
      throw new AppError("Invalid job status", 400, "VALIDATION_ERROR", [
        { field: "status", issue: `must be one of ${JOB_STATUSES.join(", ")}` },
      ]);
    }
    job.status = body.status;
  }

  const stringFields = [
    "title",
    "companyName",
    "location",
    "employmentType",
    "experienceRequired",
    "salary",
    "recruiterName",
    "recruiterEmail",
    "jobSummary",
    "source",
  ] as const;

  for (const field of stringFields) {
    if (typeof body[field] === "string") {
      (job as unknown as Record<string, unknown>)[field] = body[field];
    }
  }

  // API aliases
  if (typeof body.company === "string") job.companyName = body.company;
  if (typeof body.experience === "string") job.experienceRequired = body.experience;

  if (Array.isArray(body.skills)) {
    job.skills = body.skills.filter(
      (item: unknown): item is string => typeof item === "string",
    );
  }

  await job.save();
  ok(res, jobToDto(job));
});

export const DeleteJob = asyncHandler(async (req: Request, res: Response) => {
  assertObjectId(String(req.params.id), "id");
  const result = await JobModel.findByIdAndDelete(String(req.params.id));
  if (!result) throw new AppError("Job not found", 404, "NOT_FOUND");
  noContent(res);
});

export const BulkDeleteJobs = asyncHandler(
  async (req: Request, res: Response) => {
    const ids = req.body?.ids;
    if (!Array.isArray(ids) || !ids.length) {
      throw new AppError("ids must be a non-empty array", 400, "VALIDATION_ERROR", [
        { field: "ids", issue: "required" },
      ]);
    }
    ids.forEach((id: string) => assertObjectId(id, "ids"));

    const result = await JobModel.deleteMany({ _id: { $in: ids } });
    ok(res, { deleted: result.deletedCount });
  },
);

export const JobStats = asyncHandler(async (_req: Request, res: Response) => {
  ok(res, await getJobStats());
});

export const ReprocessJob = asyncHandler(
  async (req: Request, res: Response) => {
    assertObjectId(String(req.params.id), "id");
    const job = await reprocessJob(String(req.params.id));
    ok(res, job, 202);
  },
);
