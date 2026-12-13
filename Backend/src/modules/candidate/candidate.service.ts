import fs from "fs";
import path from "path";
import { AppError } from "../../utils/AppError";
import { generateJson } from "../../ai/ai";
import { JsonPromptForResume } from "../../ai/prompt";
import { extractResumeText } from "../resume/parser";
import { TailoredResumeModel } from "../resume/tailoredResume.model";
import { Candidate, CandidateDocument, CandidateModel } from "./candidate.model";
import {
  extractEducation,
  normaliseEducation,
  ParsedEducation,
} from "./education";

export interface ParsedResume {
  name?: string;
  email?: string;
  phone?: string;
  location?: string;
  linkedin?: string;
  skills?: string[];
  experienceYears?: string;
  projects?: { name?: string; skillsUsed?: string[]; summary?: string }[];
  experience?: { title?: string; company?: string; summary?: string }[];
  education?: { school?: string; degree?: string; period?: string }[];
}

export async function getCandidateOrNull(): Promise<CandidateDocument | null> {
  return CandidateModel.findOne().sort({ createdAt: 1 });
}

export async function getCandidateOrThrow(): Promise<CandidateDocument> {
  const candidate = await getCandidateOrNull();
  if (!candidate) {
    throw new AppError(
      "No candidate profile exists yet. Upload a resume first.",
      422,
      "RESUME_MISSING",
    );
  }
  return candidate;
}

/**
 * One-time repair for records parsed before education was extracted: read the
 * stored DOCX and fill the empty education list from its text. Runs only while
 * the list is empty, so once populated it becomes a no-op.
 */
export async function ensureCandidateEducation(
  candidate: CandidateDocument | null,
): Promise<CandidateDocument | null> {
  if (!candidate || candidate.education?.length) {
    return candidate;
  }

  const storedPath = candidate.resumeFilePath;
  if (!storedPath) {
    return candidate;
  }

  const absolute = path.isAbsolute(storedPath)
    ? storedPath
    : path.resolve(process.cwd(), storedPath);
  if (!fs.existsSync(absolute)) {
    return candidate;
  }

  try {
    const text = await extractResumeText(absolute);
    const education = extractEducation(text);
    if (education.length) {
      candidate.education = education as any;
      await candidate.save();
    }
  } catch {
    // Best-effort repair; a parsing failure must not break the profile read.
  }

  return candidate;
}

export async function parseResumeFile(filePath: string): Promise<{
  candidate: CandidateDocument;
  warnings: string[];
}> {
  if (!fs.existsSync(filePath)) {
    throw new AppError("Resume file not found", 422, "RESUME_MISSING");
  }

  const text = await extractResumeText(filePath);
  if (!text) {
    throw new AppError("The resume contains no extractable text", 422, "UNPROCESSABLE");
  }

  const parsed = await generateJson<ParsedResume>(JsonPromptForResume(text));
  const warnings: string[] = [];

  if (!parsed.name) warnings.push("The parser could not find a candidate name.");
  if (!parsed.email) warnings.push("The parser could not find a candidate email.");
  if (!parsed.skills?.length) warnings.push("The parser could not find any skills.");

  // The model normally extracts education; fall back to the document text when
  // it returns nothing usable so the profile never loses the degrees that are
  // visibly present in the DOCX.
  const education: ParsedEducation[] = normaliseEducation(parsed.education);
  const effectiveEducation = education.length
    ? education
    : extractEducation(text);
  if (!effectiveEducation.length) {
    warnings.push("The parser could not find any education entries.");
  }

  const payload: Partial<Candidate> = {
    name: parsed.name || "Unnamed Candidate",
    email: (parsed.email || `candidate-${Date.now()}@example.com`).toLowerCase(),
    phone: parsed.phone || "",
    location: parsed.location || "",
    linkedin: parsed.linkedin || "",
    skills: (parsed.skills || []).filter((item) => typeof item === "string"),
    experienceYears: parsed.experienceYears || "",
    projects: (parsed.projects || []).map((project) => ({
      name: project.name || "",
      skillsUsed: (project.skillsUsed || []).filter(
        (item) => typeof item === "string",
      ),
      summary: project.summary || "",
      tech: "",
      bullets: [],
    })) as any,
    experience: (parsed.experience || []).map((item) => ({
      title: item.title || "",
      company: item.company || "",
      summary: item.summary || "",
      role: "",
      period: "",
      location: "",
      bullets: [],
    })) as any,
    education: effectiveEducation as any,
    resumeFilePath: filePath,
    parsedAt: new Date(),
  };

  const existing = await getCandidateOrNull();
  let candidate: CandidateDocument;
  if (existing) {
    Object.assign(existing, payload);
    candidate = await existing.save();
  } else {
    candidate = await CandidateModel.create(payload);
  }

  return { candidate, warnings };
}

const EDITABLE_STRINGS = [
  "name",
  "email",
  "phone",
  "location",
  "linkedin",
  "website",
  "headline",
  "summary",
  "experienceYears",
  "availability",
  "workAuthorization",
] as const;

export async function updateCandidate(
  patch: Record<string, unknown>,
): Promise<CandidateDocument> {
  const candidate = await getCandidateOrThrow();

  for (const field of EDITABLE_STRINGS) {
    if (typeof patch[field] === "string") {
      (candidate as unknown as Record<string, unknown>)[field] = patch[field];
    }
  }

  if (typeof patch.openToRelocate === "boolean") {
    candidate.openToRelocate = patch.openToRelocate;
  }

  if (Array.isArray(patch.certifications)) {
    candidate.certifications = patch.certifications.filter(
      (item): item is string => typeof item === "string",
    );
  }

  if (Array.isArray(patch.education)) {
    candidate.education = patch.education.map((item: Record<string, unknown>) => ({
      school: typeof item.school === "string" ? item.school : "",
      degree: typeof item.degree === "string" ? item.degree : "",
      period: typeof item.period === "string" ? item.period : "",
    })) as any;
  }

  if (Array.isArray(patch.skills)) {
    const values = patch.skills;
    if (values.every((item) => typeof item === "string")) {
      candidate.skills = values as string[];
    } else {
      const groups = values.map((item: Record<string, unknown>) => ({
        category: typeof item.category === "string" ? item.category : "Skills",
        items: Array.isArray(item.items)
          ? item.items.filter((entry): entry is string => typeof entry === "string")
          : [],
      }));
      candidate.skillGroups = groups as any;
      candidate.skills = groups.flatMap((group) => group.items);
    }
  }

  if (Array.isArray(patch.experience)) {
    candidate.experience = patch.experience.map((item: Record<string, unknown>) => {
      const bullets = Array.isArray(item.bullets)
        ? item.bullets.filter((entry): entry is string => typeof entry === "string")
        : [];
      return {
        title: stringOr(item.role, item.title),
        role: stringOr(item.role),
        company: stringOr(item.company),
        period: stringOr(item.period),
        location: stringOr(item.location),
        bullets,
        summary: bullets.join("\n") || stringOr(item.summary),
      };
    }) as any;
  }

  if (Array.isArray(patch.projects)) {
    candidate.projects = patch.projects.map((item: Record<string, unknown>) => {
      const bullets = Array.isArray(item.bullets)
        ? item.bullets.filter((entry): entry is string => typeof entry === "string")
        : [];
      const tech = stringOr(item.tech);
      return {
        name: stringOr(item.name),
        tech,
        skillsUsed: tech
          ? tech.split(/[·,|/]/).map((entry) => entry.trim()).filter(Boolean)
          : [],
        bullets,
        summary: bullets.join("\n") || stringOr(item.summary),
      };
    }) as any;
  }

  return candidate.save();
}

export async function candidateStats() {
  const candidate = await getCandidateOrNull();
  if (!candidate) {
    return { tailored: 0, base: 0, avgMatchedSkills: 0 };
  }

  const tailored = await TailoredResumeModel.find({}).sort({ createdAt: -1 });
  const totalSkills = tailored.reduce(
    (sum, resume) => sum + (resume.matchedSkills?.length || 0),
    0,
  );

  return {
    tailored: tailored.length,
    base: candidate.resumeFilePath ? 1 : 0,
    avgMatchedSkills:
      tailored.length > 0 ? Math.round(totalSkills / tailored.length) : 0,
  };
}

function stringOr(...values: unknown[]): string {
  for (const value of values) {
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return "";
}

export function safeResumeFileName(original: string): string {
  const base = path.basename(original || "resume.docx");
  const cleaned = base
    .replace(/[^a-zA-Z0-9._-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
  const withExt = cleaned.toLowerCase().endsWith(".docx")
    ? cleaned
    : `${cleaned}.docx`;
  return withExt || `resume-${Date.now()}.docx`;
}
