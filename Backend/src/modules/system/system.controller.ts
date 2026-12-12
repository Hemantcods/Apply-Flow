import { Request, Response } from "express";
import mongoose from "mongoose";
import { APP_VERSION } from "../../config/env";
import { asyncHandler } from "../../utils/asyncHandler";
import { AppError } from "../../utils/AppError";
import { ok, parseDate } from "../../utils/http";
import {
  buildSystemStatus,
  checkLinkedInSession,
  deleteLinkedInSession,
  exportApplicationsCsv,
  getLinkedInLogin,
  getPublicSettings,
  gmailTest,
  llmTest,
  resetData,
  startLinkedInLogin,
  updateSettings,
} from "./system.service";

export const Health = asyncHandler(async (_req: Request, res: Response) => {
  ok(res, {
    status: mongoose.connection.readyState === 1 ? "ok" : "degraded",
    version: APP_VERSION,
    uptimeSeconds: Math.round(process.uptime()),
  });
});

export const Status = asyncHandler(async (_req: Request, res: Response) => {
  ok(res, buildSystemStatus());
});

export const GetSettings = asyncHandler(
  async (_req: Request, res: Response) => {
    ok(res, await getPublicSettings());
  },
);

export const PatchSettings = asyncHandler(
  async (req: Request, res: Response) => {
    ok(res, await updateSettings(req.body || {}));
  },
);

export const CheckLinkedInSession = asyncHandler(
  async (_req: Request, res: Response) => {
    ok(res, checkLinkedInSession());
  },
);

export const StartLinkedInLogin = asyncHandler(
  async (_req: Request, res: Response) => {
    ok(res, startLinkedInLogin(), 202);
  },
);

export const LinkedInLoginStatus = asyncHandler(
  async (req: Request, res: Response) => {
    ok(res, getLinkedInLogin(String(req.params.id)));
  },
);

export const DeleteLinkedInSession = asyncHandler(
  async (_req: Request, res: Response) => {
    deleteLinkedInSession();
    res.status(204).send();
  },
);

export const GmailTest = asyncHandler(async (req: Request, res: Response) => {
  const to = typeof req.body?.to === "string" ? req.body.to.trim() : "";
  if (!to) {
    throw new AppError("`to` is required", 400, "VALIDATION_ERROR", [
      { field: "to", issue: "required" },
    ]);
  }
  ok(res, await gmailTest(to));
});

export const LlmTest = asyncHandler(async (req: Request, res: Response) => {
  const text = typeof req.body?.text === "string" ? req.body.text : undefined;
  ok(res, await llmTest(text));
});

export const ExportApplicationsCsv = asyncHandler(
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

export const ResetData = asyncHandler(async (req: Request, res: Response) => {
  if (req.body?.confirm !== "RESET") {
    throw new AppError(
      'Reset requires { "confirm": "RESET" }',
      400,
      "VALIDATION_ERROR",
      [{ field: "confirm", issue: 'must equal "RESET"' }],
    );
  }
  const deleted = await resetData();
  ok(res, { started: true, deleted }, 202);
});
