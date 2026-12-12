import { Request, Response } from "express";
import { asyncHandler } from "../../utils/asyncHandler";
import { AppError } from "../../utils/AppError";
import {
  noContent,
  ok,
  paginated,
  parseNumber,
  parsePagination,
  parseString,
} from "../../utils/http";
import { assertObjectId } from "../../utils/ids";
import {
  rawPostToDto,
  scrapeJobToDto,
} from "../../utils/dto";
import { RawPostModel } from "../linkedIn/rawpost.model";
import {
  cancelScrapeJob,
  createScrapeJob,
  getScrapeJob,
  processScrapeJob,
  retryScrapeJob,
} from "./scrapeJob.service";
import { ScrapeJobModel } from "./scrapeJob.model";

const SORTABLE = ["createdAt", "startedAt", "finishedAt", "query", "status"];

export const CreateScrapeJob = asyncHandler(
  async (req: Request, res: Response) => {
    const body = req.body || {};
    const idempotencyKey =
      req.header("Idempotency-Key") || body.idempotencyKey || null;

    const job = await createScrapeJob({
      query: body.query,
      maxPosts: parseNumber(body.maxPosts),
      postedWithinHours: parseNumber(body.postedWithinHours),
      requireEmail:
        typeof body.requireEmail === "boolean" ? body.requireEmail : undefined,
      autoProcess:
        typeof body.autoProcess === "boolean" ? body.autoProcess : undefined,
      idempotencyKey,
    });

    ok(res, scrapeJobToDto(job), 202);
  },
);

export const ListScrapeJobs = asyncHandler(
  async (req: Request, res: Response) => {
    const pagination = parsePagination(req, SORTABLE, "createdAt");
    const filter: Record<string, unknown> = {};

    const status = parseString(req.query.status);
    if (status) filter.status = status;
    const query = parseString(req.query.q);
    if (query) filter.query = { $regex: escapeRegex(query), $options: "i" };

    const [items, total] = await Promise.all([
      ScrapeJobModel.find(filter)
        .sort(pagination.sort)
        .skip(pagination.skip)
        .limit(pagination.limit),
      ScrapeJobModel.countDocuments(filter),
    ]);

    paginated(res, items.map(scrapeJobToDto), total, pagination);
  },
);

export const GetScrapeJob = asyncHandler(async (req: Request, res: Response) => {
  assertObjectId(String(req.params.id), "id");
  const job = await getScrapeJob(String(req.params.id));
  ok(res, scrapeJobToDto(job));
});

export const CancelScrapeJob = asyncHandler(
  async (req: Request, res: Response) => {
    assertObjectId(String(req.params.id), "id");
    const job = await cancelScrapeJob(String(req.params.id));
    ok(res, scrapeJobToDto(job), 202);
  },
);

export const ProcessScrapeJob = asyncHandler(
  async (req: Request, res: Response) => {
    assertObjectId(String(req.params.id), "id");
    const job = await processScrapeJob(String(req.params.id), {
      onlyPending: req.body?.onlyPending,
      retryFailed: req.body?.retryFailed,
    });
    ok(res, scrapeJobToDto(job), 202);
  },
);

export const RetryScrapeJob = asyncHandler(
  async (req: Request, res: Response) => {
    assertObjectId(String(req.params.id), "id");
    const fromStage = req.body?.fromStage === "process" ? "process" : "scrape";
    const job = await retryScrapeJob(String(req.params.id), fromStage);
    ok(res, scrapeJobToDto(job), 202);
  },
);

export const ListRawPosts = asyncHandler(
  async (req: Request, res: Response) => {
    assertObjectId(String(req.params.id), "id");
    const pagination = parsePagination(req, ["scrapedAt", "postedAt"], "scrapedAt");
    const filter: Record<string, unknown> = { scrapeJobId: String(req.params.id) };

    const status = parseString(req.query.status);
    if (status) filter.processingStatus = status;
    const hasEmail = parseString(req.query.hasEmail);
    if (hasEmail === "true") {
      filter.content = { $regex: /[^\s@]+@[^\s@]+\.[^\s@]+/.source, $options: "i" };
    }

    const [items, total] = await Promise.all([
      RawPostModel.find(filter)
        .sort(pagination.sort)
        .skip(pagination.skip)
        .limit(pagination.limit),
      RawPostModel.countDocuments(filter),
    ]);

    paginated(res, items.map(rawPostToDto), total, pagination);
  },
);

export const ScrapeJobStats = asyncHandler(
  async (req: Request, res: Response) => {
    const days = parseNumber(req.query.days) ?? 7;
    const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
    const jobs = await ScrapeJobModel.find({ createdAt: { $gte: since } });

    const totals = jobs.reduce(
      (acc, job) => {
        acc.postsScanned += job.counts?.found || 0;
        acc.postsKept += job.counts?.kept || 0;
        acc.jobsCreated += job.counts?.jobsCreated || 0;
        if (job.durationMs != null) {
          acc.durationSum += job.durationMs;
          acc.durationCount += 1;
        }
        return acc;
      },
      {
        postsScanned: 0,
        postsKept: 0,
        jobsCreated: 0,
        durationSum: 0,
        durationCount: 0,
      },
    );

    ok(res, {
      runs: jobs.length,
      postsScanned: totals.postsScanned,
      postsKept: totals.postsKept,
      jobsCreated: totals.jobsCreated,
      avgDurationMs:
        totals.durationCount > 0
          ? Math.round(totals.durationSum / totals.durationCount)
          : 0,
    });
  },
);

export const DeleteScrapeJob = asyncHandler(
  async (req: Request, res: Response) => {
    assertObjectId(String(req.params.id), "id");
    const job = await ScrapeJobModel.findById(String(req.params.id));
    if (!job) {
      throw new AppError("Scrape job not found", 404, "NOT_FOUND");
    }
    if (req.query.cascade === "true") {
      await RawPostModel.deleteMany({ scrapeJobId: String(req.params.id) });
    }
    await job.deleteOne();
    noContent(res);
  },
);

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
