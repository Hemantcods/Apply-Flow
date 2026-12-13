import fs from "fs";
import path from "path";
import { Request, Response } from "express";
import multer from "multer";
import { env } from "../../config/env";
import { AppError } from "../../utils/AppError";
import { asyncHandler } from "../../utils/asyncHandler";
import { noContent, ok, parseNumber } from "../../utils/http";
import { assertObjectId } from "../../utils/ids";
import { candidateToDto, tailoredResumeToDto } from "../../utils/dto";
import { TailoredResumeModel } from "../resume/tailoredResume.model";
import { CandidateDocument } from "./candidate.model";
import {
  candidateStats,
  ensureCandidateEducation,
  getCandidateOrNull,
  getCandidateOrThrow,
  parseResumeFile,
  safeResumeFileName,
  updateCandidate,
} from "./candidate.service";

const uploadDir = path.resolve(process.cwd(), env.UPLOAD_DIR);
fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) =>
    cb(null, `${Date.now()}-${safeResumeFileName(file.originalname)}`),
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const isDocx =
      file.originalname.toLowerCase().endsWith(".docx") ||
      file.mimetype ===
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
    if (!isDocx) {
      cb(new AppError("Only .docx resumes are supported", 400, "VALIDATION_ERROR"));
      return;
    }
    cb(null, true);
  },
}).single("resume");

export const GetCandidate = asyncHandler(
  async (_req: Request, res: Response) => {
    const candidate = await ensureCandidateEducation(
      await getCandidateOrNull(),
    );
    if (!candidate) {
      throw new AppError(
        "No candidate profile exists yet",
        404,
        "NOT_FOUND",
      );
    }
    ok(res, candidateToDto(candidate));
  },
);

export const PatchCandidate = asyncHandler(
  async (req: Request, res: Response) => {
    const candidate = await updateCandidate(req.body || {});
    ok(res, candidateToDto(candidate));
  },
);

export const UploadResume = asyncHandler(
  async (req: Request, res: Response) => {
    const file = req.file;
    if (!file) {
      throw new AppError(
        "A .docx file is required in the `resume` field",
        400,
        "VALIDATION_ERROR",
        [{ field: "resume", issue: "required" }],
      );
    }

    try {
      const { candidate, warnings } = await parseResumeFile(file.path);
      ok(res, candidateToDto(candidate), 200, { warnings });
    } catch (error) {
      // Do not keep a file that could not be parsed.
      fs.rm(file.path, { force: true }, () => undefined);
      throw error;
    }
  },
);

export const DownloadResume = asyncHandler(
  async (_req: Request, res: Response) => {
    const candidate = await getCandidateOrThrow();
    sendResumeFile(res, candidate, candidate.resumeFilePath, "resume.docx");
  },
);

export const ReparseResume = asyncHandler(
  async (_req: Request, res: Response) => {
    const candidate = await getCandidateOrThrow();
    if (!candidate.resumeFilePath) {
      throw new AppError("No base resume is stored", 422, "RESUME_MISSING");
    }
    const result = await parseResumeFile(candidate.resumeFilePath);
    ok(res, candidateToDto(result.candidate), 200, {
      warnings: result.warnings,
    });
  },
);

export const ListTailoredResumes = asyncHandler(
  async (req: Request, res: Response) => {
    const limit = Math.min(parseNumber(req.query.limit) ?? 5, 50);
    const resumes = await TailoredResumeModel.find()
      .sort({ createdAt: -1 })
      .limit(limit);
    ok(res, resumes.map(tailoredResumeToDto));
  },
);

export const LatestTailoredResume = asyncHandler(
  async (_req: Request, res: Response) => {
    const resume = await TailoredResumeModel.findOne().sort({ createdAt: -1 });
    if (!resume) {
      throw new AppError("No tailored resume exists yet", 404, "NOT_FOUND");
    }
    ok(res, tailoredResumeToDto(resume));
  },
);

export const DownloadTailoredResume = asyncHandler(
  async (req: Request, res: Response) => {
    assertObjectId(String(req.params.id), "id");
    const resume = await TailoredResumeModel.findById(String(req.params.id));
    if (!resume) {
      throw new AppError("Tailored resume not found", 404, "NOT_FOUND");
    }
    const absolute = path.resolve(process.cwd(), resume.filePath);
    if (!fs.existsSync(absolute)) {
      throw new AppError("The tailored resume file is missing", 404, "NOT_FOUND");
    }
    res.download(absolute, resume.fileName);
  },
);

export const CandidateStats = asyncHandler(
  async (_req: Request, res: Response) => {
    ok(res, await candidateStats());
  },
);

export const uploadResumeMiddleware = upload;

function sendResumeFile(
  res: Response,
  candidate: CandidateDocument,
  storedPath: string | null | undefined,
  fallbackName: string,
): void {
  if (!storedPath) {
    throw new AppError("No resume file is stored", 404, "NOT_FOUND");
  }
  const absolute = path.isAbsolute(storedPath)
    ? storedPath
    : path.resolve(process.cwd(), storedPath);
  if (!fs.existsSync(absolute)) {
    throw new AppError("The resume file is missing on disk", 404, "NOT_FOUND");
  }
  const name = safeResumeFileName(
    `${candidate.name.replace(/\s+/g, "_")}_${fallbackName}`,
  );
  res.download(absolute, name);
}
