import express from "express";
import cors from "cors";
import { env } from "./config/env";
import { authenticate } from "./middleware/auth";
import { errorHandler, notFound } from "./middleware/error";
import { requestId } from "./middleware/requestId";
import authRouter from "./modules/auth/auth.routes";
import scrapeJobRouter from "./modules/scrapeJob/scrapeJob.routes";
import jobRouter from "./modules/job/job.routes";
import candidateRouter from "./modules/candidate/routes";
import {
  applicationRouter,
  batchRouter,
} from "./modules/application/application.routes";
import dashboardRouter from "./modules/dashboard/dashboard.routes";
import systemRouter from "./modules/system/system.routes";
import { Health } from "./modules/system/system.controller";

const app = express();

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      if (env.ALLOW_ALL_ORIGINS || origin === env.FRONTEND_ORIGIN) {
        return callback(null, true);
      }
      return callback(null, false);
    },
    credentials: true,
    allowedHeaders: [
      "Authorization",
      "Content-Type",
      "Idempotency-Key",
      "X-Request-Id",
    ],
    exposedHeaders: ["X-Request-Id", "Retry-After"],
  }),
);

app.use(requestId);
app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true }));

// Public endpoints
app.get("/health", Health);
app.get("/api/v1/health", Health);
app.use("/api/v1/auth", authRouter);

// Everything below requires the shared workspace session or backend token.
app.use("/api/v1", authenticate);

app.use("/api/v1/system", systemRouter);
app.use("/api/v1/dashboard", dashboardRouter);
app.use("/api/v1/scrape-jobs", scrapeJobRouter);
app.use("/api/v1/jobs", jobRouter);
app.use("/api/v1/candidate", candidateRouter);
app.use("/api/v1/application-batches", batchRouter);
app.use("/api/v1/applications", applicationRouter);

app.use(notFound);
app.use(errorHandler);

export default app;
