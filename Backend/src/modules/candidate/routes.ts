import express from "express";
import {
  CandidateStats,
  DownloadResume,
  DownloadTailoredResume,
  GetCandidate,
  LatestTailoredResume,
  ListTailoredResumes,
  PatchCandidate,
  ReparseResume,
  UploadResume,
  uploadResumeMiddleware,
} from "./controller";

const router = express.Router();

router.get("/", GetCandidate);
router.patch("/", PatchCandidate);

router.post("/resume", uploadResumeMiddleware, UploadResume);
router.get("/resume", DownloadResume);
router.post("/resume/reparse", ReparseResume);

router.get("/resumes/tailored", ListTailoredResumes);
router.get("/resumes/tailored/latest", LatestTailoredResume);
router.get("/resumes/tailored/:id/download", DownloadTailoredResume);

router.get("/stats", CandidateStats);

export default router;
