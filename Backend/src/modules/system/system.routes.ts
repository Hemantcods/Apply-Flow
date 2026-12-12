import express from "express";
import {
  CheckLinkedInSession,
  DeleteLinkedInSession,
  ExportApplicationsCsv,
  GetSettings,
  GmailTest,
  Health,
  LinkedInLoginStatus,
  LlmTest,
  PatchSettings,
  ResetData,
  StartLinkedInLogin,
  Status,
} from "./system.controller";

const router = express.Router();

router.get("/health", Health);
router.get("/status", Status);

router.get("/settings", GetSettings);
router.patch("/settings", PatchSettings);

router.post("/linkedin/session/check", CheckLinkedInSession);
router.post("/linkedin/session/login", StartLinkedInLogin);
router.get("/linkedin/session/login/:id", LinkedInLoginStatus);
router.delete("/linkedin/session", DeleteLinkedInSession);

router.post("/gmail/test", GmailTest);
router.post("/llm/test", LlmTest);

router.get("/export/applications.csv", ExportApplicationsCsv);
router.post("/data/reset", ResetData);

export default router;
