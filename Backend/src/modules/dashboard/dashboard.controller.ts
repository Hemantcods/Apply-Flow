import { Request, Response } from "express";
import { asyncHandler } from "../../utils/asyncHandler";
import { ok, parseDate, parseNumber } from "../../utils/http";
import {
  buildActivity,
  buildFunnel,
  buildSummary,
  buildTimeseries,
  topCompanies,
} from "./dashboard.service";

export const Summary = asyncHandler(async (_req: Request, res: Response) => {
  ok(res, await buildSummary());
});

export const Timeseries = asyncHandler(async (req: Request, res: Response) => {
  const days = parseNumber(req.query.days) ?? 14;
  ok(res, await buildTimeseries(days));
});

export const Activity = asyncHandler(async (req: Request, res: Response) => {
  const limit = parseNumber(req.query.limit) ?? 10;
  ok(res, await buildActivity(limit));
});

export const Funnel = asyncHandler(async (req: Request, res: Response) => {
  const from = parseDate(req.query.from);
  const to = parseDate(req.query.to);
  ok(res, await buildFunnel(from, to));
});

export const TopCompanies = asyncHandler(
  async (req: Request, res: Response) => {
    const limit = parseNumber(req.query.limit) ?? 6;
    ok(res, await topCompanies(limit));
  },
);
