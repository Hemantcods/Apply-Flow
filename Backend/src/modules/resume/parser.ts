import fs from "fs";
import path from "path";
import { execFile } from "child_process";
import { promisify } from "util";
import mammoth from "mammoth";
import { env } from "../../config/env";

const execFileAsync = promisify(execFile);

/**
 * Extract the plain text of a `.docx` resume. Used by the resume parser and
 * by the candidate upload endpoint.
 */
export async function extractResumeText(filePath: string): Promise<string> {
  const result = await mammoth.extractRawText({ path: filePath });
  return (result.value || "").trim();
}

function generatedDir(): string {
  const dir = path.resolve(process.cwd(), env.GENERATED_DIR);
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

export async function createTailoredResume(
  originalResumePath: string,
  resumeEnhancements: {
    summary: string;
    skills: Record<string, string>;
    project_bullets: Record<string, string[]>;
  },
): Promise<string> {
  const dir = generatedDir();
  const stamp = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const outputPath = path.join(dir, `${stamp}.docx`);
  const updatesPath = path.join(dir, `${stamp}_updates.json`);

  fs.writeFileSync(updatesPath, JSON.stringify(resumeEnhancements, null, 2));

  const PYTHON_PATH = path.resolve(
    process.cwd(),
    "src",
    "modules",
    "resume",
    "python",
    "venv",
    "Scripts",
    "python.exe",
  );

  const SCRIPT_PATH = path.resolve(
    process.cwd(),
    "src",
    "modules",
    "resume",
    "python",
    "update_resume.py",
  );

  try {
    await execFileAsync(PYTHON_PATH, [
      SCRIPT_PATH,
      originalResumePath,
      outputPath,
      updatesPath,
    ]);
  } catch (error) {
    console.error("Resume tailoring failed", error);
    throw error;
  } finally {
    // The updates file is an intermediate; never keep it next to the resume.
    fs.rm(updatesPath, { force: true }, () => undefined);
  }

  return outputPath;
}
