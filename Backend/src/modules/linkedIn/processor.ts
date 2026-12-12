import { generateJson } from "../../ai/ai";
import { JsonPromptFromPost } from "../../ai/prompt";
import { RawPost } from "./rawpost.model";
import { JobExtraction } from "./types";

export function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

export function containsEmail(text: string): boolean {
  const emailRegex =
    /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/;
  return emailRegex.test(text);
}

export interface ExtractedJob {
  title: string | null;
  companyName: string | null;
  recruiterName: string | null;
  recruiterEmail: string;
  linkedinProfile: string | null;
  location: string | null;
  employmentType: string | null;
  experienceRequired: string | null;
  skills: string[];
  jobSummary: string | null;
  postUrl: string;
  scrapeJobId: string;
  postedAt: Date | null;
}

interface ProcessOptions {
  onPostProcessed?: (post: RawPost, job: ExtractedJob | null) => Promise<void> | void;
  shouldCancel?: () => boolean;
}

/**
 * Run the LLM extraction over the raw posts.
 *
 * The extraction prompt still emits `email`; the processor is the single place
 * that maps it onto the persisted `recruiterEmail` field. This is what makes
 * the apply flow work (previously Mongoose silently dropped `email`).
 */
export async function processPosts(
  posts: RawPost[],
  options: ProcessOptions = {},
): Promise<ExtractedJob[]> {
  const jobs: ExtractedJob[] = [];

  for (const post of posts) {
    if (options.shouldCancel?.()) break;

    try {
      const prompt = JsonPromptFromPost([post.content]);
      const extracted = await generateJson<JobExtraction | JobExtraction[]>(prompt);
      const result = Array.isArray(extracted) ? extracted[0] : extracted;

      if (!result) {
        await options.onPostProcessed?.(post, null);
        continue;
      }

      const email = (result.email || "").trim();
      if (!isValidEmail(email)) {
        await options.onPostProcessed?.(post, null);
        continue;
      }

      const job: ExtractedJob = {
        title: result.title ?? null,
        companyName: result.companyName ?? null,
        recruiterName: result.recruiterName ?? null,
        recruiterEmail: email,
        linkedinProfile: result.linkedinProfile ?? null,
        location: result.location ?? null,
        employmentType: result.employmentType ?? null,
        experienceRequired: result.experienceRequired ?? null,
        skills: Array.isArray(result.skills) ? result.skills : [],
        jobSummary: result.jobSummary ?? null,
        postUrl: post.postUrl,
        scrapeJobId: post.scrapeJobId,
        postedAt: post.postedAt ?? null,
      };

      jobs.push(job);
      await options.onPostProcessed?.(post, job);
    } catch (error) {
      console.error(`Failed processing post: ${post.postUrl}`, error);
      await options.onPostProcessed?.(post, null);
    }
  }

  return jobs;
}
