import fs from "fs";
import path from "path";
import { execFile } from "child_process";
import { promisify } from "util";
import os from "os";

const execFileAsync = promisify(execFile);

export async function createTailoredResume(
  originalResumePath: string,
  resumeEnhancements: {
    summary: string;
    skills: Record<string, string>;
    project_bullets: Record<string, string[]>;
  }
) {
  fs.mkdirSync("./generated", {
    recursive: true,
  });

  const outputPath = path.join(
    "./generated",
    `${Date.now()}.docx`
  );

  const updatesPath = path.join(
    "./generated",
    `${Date.now()}_updates.json`
  );

  fs.writeFileSync(
    updatesPath,
    JSON.stringify(resumeEnhancements, null, 2)
  );


  
  const PYTHON_PATH = path.resolve(
    process.cwd(),
    "src",
    "modules",
    "resume",
    "python",
    "venv",
    "Scripts",
    "python.exe"
  );
  
  const SCRIPT_PATH = path.resolve(
    process.cwd(),
    "src",
    "modules",
    "resume",
    "python",
    "update_resume.py"
  );
  try {
    
  await execFileAsync(PYTHON_PATH, [
    SCRIPT_PATH,
    originalResumePath,
    outputPath,
    updatesPath,
  ]);
  } catch (err) {
    console.log(err)
  }
  return outputPath;
}