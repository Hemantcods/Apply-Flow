import express from "express";
import {
  CancelScrapeJob,
  CreateScrapeJob,
  DeleteScrapeJob,
  GetScrapeJob,
  ListRawPosts,
  ListScrapeJobs,
  ProcessScrapeJob,
  RetryScrapeJob,
  ScrapeJobStats,
} from "./scrapeJob.controller";

const router = express.Router();

router.post("/", CreateScrapeJob);
router.get("/", ListScrapeJobs);
router.get("/stats", ScrapeJobStats);
router.get("/:id", GetScrapeJob);
router.post("/:id/cancel", CancelScrapeJob);
router.post("/:id/process", ProcessScrapeJob);
router.post("/:id/retry", RetryScrapeJob);
router.get("/:id/raw-posts", ListRawPosts);
router.delete("/:id", DeleteScrapeJob);

export default router;
