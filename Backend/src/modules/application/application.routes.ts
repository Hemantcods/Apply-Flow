import express from "express";
import {
  ApplicationStats,
  CancelBatch,
  CreateBatch,
  DeleteApplication,
  DeleteBatch,
  DownloadApplicationResume,
  ExportApplications,
  GetApplication,
  GetBatch,
  ListApplications,
  ListBatchApplications,
  ListBatches,
  PatchApplication,
  ResendApplication,
  RetryBatch,
} from "./application.controller";

export const applicationRouter = express.Router();
applicationRouter.get("/", ListApplications);
applicationRouter.get("/stats", ApplicationStats);
applicationRouter.get("/export", ExportApplications);
applicationRouter.get("/:id", GetApplication);
applicationRouter.get("/:id/resume", DownloadApplicationResume);
applicationRouter.post("/:id/resend", ResendApplication);
applicationRouter.patch("/:id", PatchApplication);
applicationRouter.delete("/:id", DeleteApplication);

export const batchRouter = express.Router();
batchRouter.post("/", CreateBatch);
batchRouter.get("/", ListBatches);
batchRouter.get("/:id", GetBatch);
batchRouter.post("/:id/cancel", CancelBatch);
batchRouter.get("/:id/applications", ListBatchApplications);
batchRouter.post("/:id/retry", RetryBatch);
batchRouter.delete("/:id", DeleteBatch);

export default applicationRouter;
