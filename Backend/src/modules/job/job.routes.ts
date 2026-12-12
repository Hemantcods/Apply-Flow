import express from "express";
import {
  BulkDeleteJobs,
  DeleteJob,
  GetJob,
  JobStats,
  ListJobs,
  ReprocessJob,
  UpdateJob,
} from "./job.controller";

const router = express.Router();

router.get("/", ListJobs);
router.get("/stats", JobStats);
router.post("/bulk-delete", BulkDeleteJobs);
router.get("/:id", GetJob);
router.patch("/:id", UpdateJob);
router.delete("/:id", DeleteJob);
router.post("/:id/reprocess", ReprocessJob);

export default router;
