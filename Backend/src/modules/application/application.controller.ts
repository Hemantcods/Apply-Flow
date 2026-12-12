import fs from "fs";
import path from "path";
import { Request, Response } from "express";
import { asyncHandler } from "../../utils/asyncHandler";
import { AppError } from "../../utils/AppError";
import {
  noContent,
  ok,
  paginated,
  parseDate,
  parsePagination,
  parseString,
} from "../../utils/http";
import { assertObjectId } from "../../utils/ids";
import { applicationToDto, batchToDto } from "../../utils/dto";
import {
  ApplicationBatchModel,
  ApplicationModel,
} from "./application.model";
import { CandidateModel } from "../candidate/candidate.model";
import { TailoredResumeModel } from "../resume/tailoredResume.model";
import {
  cancelBatch,
  createApplicationBatch,
  getBatchOrThrow,
  resendApplication,
  retryBatch,
} from "./application.service";
import { buildFunnel, buildStats } from "../dashboard/dashboard.service";
import { exportApplicationsCsv } from "../system/system.service";

const JOB_SELECT =
  "title companyName recruiterName recruiterEmail location employmentType salary jobSummary postUrl";

const SORT_MAP: Record<string, string> = {
  sentAt: "appliedAt",
  appliedAt: "appliedAt",
  repliedAt: "repliedAt",
  createdAt: "createdAt",
  updatedAt: "updatedAt",
  status: "status",
  company: "company",
  jobTitle: "jobTitle",
};

const APPLICATION_STATUSES = [
  "sent",
  "opened",
  "replied",
  "interview",
  "offer",
  "rejected",
  "failed",
];

const REPLY_STATUSES = ["replied", "interview", "offer"];

function applicationPagination(req: Request) {
  const pagination = parsePagination(req, Object.keys(SORT_MAP), "appliedAt");
  const [field, direction] = Object.entries(pagination.sort)[0];
  pagination.sort = { [SORT_MAP[field] || field]: direction };
  return pagination;
}

function buildApplicationFilter(req: Request): Record<string, unknown> {
  const filter: Record<string, unknown> = {};
  const and: Record<string, unknown>[] = [];

  const status = parseString(req.query.status);
  if (status) filter.status = status;

  const company = parseString(req.query.company);
  if (company) {
    filter.company = { $regex: escapeRegex(company), $options: "i" };
  }

  const q = parseString(req.query.q);
  if (q) {
    const regex = { $regex: escapeRegex(q), $options: "i" };
    and.push({
      $or: [
        { jobTitle: regex },
        { company: regex },
        { recruiterEmail: regex },
      ],
    });
  }

  const from = parseDate(req.query.from);
  const to = parseDate(req.query.to);
  if (from || to) {
    const range: Record<string, Date> = {};
    if (from) range.$gte = from;
    if (to) range.$lte = to;
    filter.appliedAt = range;
  }

  if (and.length) filter.$and = and;
  return filter;
}

// ---------------------------------------------------------------------------
// Applications
// ---------------------------------------------------------------------------

export const ListApplications = asyncHandler(
  async (req: Request, res: Response) => {
    const pagination = applicationPagination(req);
    const filter = buildApplicationFilter(req);

    const [items, total] = await Promise.all([
      ApplicationModel.find(filter)
        .populate({ path: "jobId", select: JOB_SELECT })
        .sort(pagination.sort)
        .skip(pagination.skip)
        .limit(pagination.limit),
      ApplicationModel.countDocuments(filter),
    ]);

    paginated(
      res,
      items.map((item) => applicationToDto(item as unknown as Record<string, unknown>)),
      total,
      pagination,
    );
  },
);

export const GetApplication = asyncHandler(
  async (req: Request, res: Response) => {
    assertObjectId(String(req.params.id), "id");
    const application = await ApplicationModel.findById(String(req.params.id)).populate({
      path: "jobId",
      select: JOB_SELECT,
    });
    if (!application) {
      throw new AppError("Application not found", 404, "NOT_FOUND");
    }
    ok(res, applicationToDto(application as unknown as Record<string, unknown>));
  },
);

export const DownloadApplicationResume = asyncHandler(
  async (req: Request, res: Response) => {
    assertObjectId(String(req.params.id), "id");
    const application = await ApplicationModel.findById(String(req.params.id));
    if (!application) {
      throw new AppError("Application not found", 404, "NOT_FOUND");
    }

    let filePath = application.tailoredResumePath || null;
    let fileName = "Resume.docx";

    let resume = application.resumeId
      ? await TailoredResumeModel.findById(application.resumeId)
      : null;
    if (!resume) {
      resume = await TailoredResumeModel.findOne({ applicationId: application._id });
    }
    if (resume) {
      if (!filePath) filePath = resume.filePath;
      fileName = resume.fileName || fileName;
    }

    if (!filePath) {
      const candidate = await CandidateModel.findOne().sort({ createdAt: 1 });
      filePath = candidate?.resumeFilePath || null;
    }
    if (!filePath) {
      throw new AppError(
        "No resume is stored for this application",
        404,
        "RESUME_MISSING",
      );
    }

    const absolute = path.isAbsolute(filePath)
      ? filePath
      : path.resolve(process.cwd(), filePath);
    if (!fs.existsSync(absolute)) {
      throw new AppError("The resume file is missing", 404, "NOT_FOUND");
    }
    res.download(absolute, fileName);
  },
);

export const ResendApplication = asyncHandler(
  async (req: Request, res: Response) => {
    assertObjectId(String(req.params.id), "id");
    const dryRun = req.body?.dryRun === true;
    const result = await resendApplication(String(req.params.id), dryRun);
    ok(res, result, 202);
  },
);

export const PatchApplication = asyncHandler(
  async (req: Request, res: Response) => {
    assertObjectId(String(req.params.id), "id");
    const application = await ApplicationModel.findById(String(req.params.id));
    if (!application) {
      throw new AppError("Application not found", 404, "NOT_FOUND");
    }

    const body = req.body || {};

    if (body.status !== undefined) {
      if (!APPLICATION_STATUSES.includes(body.status)) {
        throw new AppError("Invalid application status", 400, "VALIDATION_ERROR", [
          {
            field: "status",
            issue: `must be one of ${APPLICATION_STATUSES.join(", ")}`,
          },
        ]);
      }
      application.status = body.status;

      if (REPLY_STATUSES.includes(body.status) && !application.repliedAt) {
        application.repliedAt = new Date();
      }
      if (body.status === "sent" || body.status === "failed") {
        application.repliedAt = null;
      }
    }

    if (body.repliedAt !== undefined) {
      if (body.repliedAt === null) {
        application.repliedAt = null;
      } else {
        const parsed = parseDate(body.repliedAt);
        if (!parsed) {
          throw new AppError("Invalid repliedAt", 400, "VALIDATION_ERROR", [
            { field: "repliedAt", issue: "invalid date" },
          ]);
        }
        application.repliedAt = parsed;
      }
    }

    await application.save();
    await application.populate({ path: "jobId", select: JOB_SELECT });

    ok(res, applicationToDto(application as unknown as Record<string, unknown>));
  },
);

export const DeleteApplication = asyncHandler(
  async (req: Request, res: Response) => {
    assertObjectId(String(req.params.id), "id");
    const result = await ApplicationModel.findByIdAndDelete(String(req.params.id));
    if (!result) {
      throw new AppError("Application not found", 404, "NOT_FOUND");
    }
    noContent(res);
  },
);

export const ApplicationStats = asyncHandler(
  async (req: Request, res: Response) => {
    const from = parseDate(req.query.from);
    const to = parseDate(req.query.to);
    const [stats, funnel] = await Promise.all([
      buildStats(from, to),
      buildFunnel(from, to),
    ]);
    ok(res, { stats, funnel });
  },
);

export const ExportApplications = asyncHandler(
  async (req: Request, res: Response) => {
    const csv = await exportApplicationsCsv(
      parseDate(req.query.from),
      parseDate(req.query.to),
    );
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="applications-${new Date()
        .toISOString()
        .slice(0, 10)}.csv"`,
    );
    res.status(200).send(csv);
  },
);

// ---------------------------------------------------------------------------
// Application batches
// ---------------------------------------------------------------------------

export const CreateBatch = asyncHandler(
  async (req: Request, res: Response) => {
    const body = req.body || {};
    const idempotencyKey =
      req.header("Idempotency-Key") || body.idempotencyKey || null;

    const batch = await createApplicationBatch({
      jobIds: body.jobIds,
      options: body.options,
      idempotencyKey,
    });

    ok(res, batchToDto(batch), 202);
  },
);

export const ListBatches = asyncHandler(
  async (req: Request, res: Response) => {
    const pagination = parsePagination(
      req,
      ["createdAt", "startedAt", "finishedAt", "status", "progress"],
      "createdAt",
    );
    const filter: Record<string, unknown> = {};
    const status = parseString(req.query.status);
    if (status) filter.status = status;

    const [items, total] = await Promise.all([
      ApplicationBatchModel.find(filter)
        .sort(pagination.sort)
        .skip(pagination.skip)
        .limit(pagination.limit),
      ApplicationBatchModel.countDocuments(filter),
    ]);

    paginated(
      res,
      items.map((item) => batchToDto(item as unknown as Record<string, unknown>)),
      total,
      pagination,
    );
  },
);

export const GetBatch = asyncHandler(async (req: Request, res: Response) => {
  assertObjectId(String(req.params.id), "id");
  const batch = await getBatchOrThrow(String(req.params.id));
  ok(res, batchToDto(batch));
});

export const CancelBatch = asyncHandler(
  async (req: Request, res: Response) => {
    assertObjectId(String(req.params.id), "id");
    const batch = await cancelBatch(String(req.params.id));
    ok(res, batchToDto(batch), 202);
  },
);

export const ListBatchApplications = asyncHandler(
  async (req: Request, res: Response) => {
    assertObjectId(String(req.params.id), "id");
    await getBatchOrThrow(String(req.params.id));

    const pagination = applicationPagination(req);
    const filter: Record<string, unknown> = { batchId: String(req.params.id) };
    const status = parseString(req.query.status);
    if (status) filter.status = status;

    const [items, total] = await Promise.all([
      ApplicationModel.find(filter)
        .populate({ path: "jobId", select: JOB_SELECT })
        .sort(pagination.sort)
        .skip(pagination.skip)
        .limit(pagination.limit),
      ApplicationModel.countDocuments(filter),
    ]);

    paginated(
      res,
      items.map((item) => applicationToDto(item as unknown as Record<string, unknown>)),
      total,
      pagination,
    );
  },
);

export const RetryBatch = asyncHandler(
  async (req: Request, res: Response) => {
    assertObjectId(String(req.params.id), "id");
    const applicationIds = Array.isArray(req.body?.applicationIds)
      ? req.body.applicationIds
          .filter((item: unknown): item is string => typeof item === "string")
          .map((item: string) => item.trim())
          .filter(Boolean)
      : undefined;
    applicationIds?.forEach((id: string) => assertObjectId(id, "applicationIds"));

    const batch = await retryBatch(String(req.params.id), applicationIds);
    ok(res, batchToDto(batch), 202);
  },
);

export const DeleteBatch = asyncHandler(
  async (req: Request, res: Response) => {
    assertObjectId(String(req.params.id), "id");
    const result = await ApplicationBatchModel.findByIdAndDelete(String(req.params.id));
    if (!result) {
      throw new AppError("Application batch not found", 404, "NOT_FOUND");
    }
    noContent(res);
  },
);

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
