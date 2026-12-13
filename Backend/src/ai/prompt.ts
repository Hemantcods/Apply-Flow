import {
  Candidate,
  CandidateDocument,
} from "../modules/candidate/candidate.model";
import { Job, JobDocument } from "../modules/job/job.model";

export function JsonPromptFromPost(posts: string[]) {
  const formattedPosts = posts.map((post, index) => ({
    index,
    content: post,
  }));
  return `
You are an information extraction system.

Extract job information from each LinkedIn post.

There are exactly ${posts.length} posts.

Return exactly ${posts.length} JSON objects.

Rules:
- Return ONLY valid JSON.
- Do not wrap the response in markdown.
- Do not add explanations.
- Preserve the input index exactly.
- There are multiple Job posts in the Posts return them in the schema, in the from of json in array
- If there are multiple posts return the posts data in a array, with the respective index
- If a post is not a job post, return all fields as null/empty values.
- If recruter email is not present, return all other fields as null/empty values.
- Extract only information explicitly present in the post.

Output Schema:

[
  {
    "index": 0,
    "title": "",
    "companyName": "",
    "recruiterName": "",
    "location": "",
    "employmentType": "",
    "experienceRequired": "",
    "skills": [],
    "email": "",
    "linkedinProfile": "",
    "jobSummary": ""
  }
]

Posts:
${JSON.stringify(formattedPosts, null, 2)}
`;
}

export function JsonPromptForResume(resumeText: string) {
  return `You are a resume parser.

Extract candidate information.

Return ONLY valid JSON.

{
  "name": "",
  "email": "",
  "phone": "",
  "location": "",
  "linkedin":"",
  "skills": [],
  "experienceYears": "",
  "projects": [
    {
      "name": "",
      "skillsUsed": [],
      "summary": ""
    }
  ],
  "experience": [
    {
      "title": "",
      "company": "",
      "summary": ""
    }
  ],
  "education": [
    {
      "school": "",
      "degree": "",
      "period": ""
    }
  ]
}

Rules:
- Copy values exactly as written in the resume; do not invent schools, degrees or dates.
- Include every education entry, including school-level qualifications.
- Use "" for a field that is not present.

Resume:
${resumeText}`;
}
export function ApplicationPrompt(
  candidate: CandidateDocument,
  job: JobDocument,
) {
  return `
You are an expert technical recruiter.

Candidate:
${JSON.stringify(candidate)}

Job:
${JSON.stringify(job)}

TASK:

1. Identify the most relevant skills.
2. Generate 3-5 recruiter highlights.
3. Rewrite the resume summary.
4. Suggest at most:
   - 3 skill additions
   - 2 project bullets per project

RULES:

- Do NOT invent technologies.
- Do NOT invent employers.
- Do NOT invent years of experience.
- Only emphasize existing experience.
- Add keywords from the job description where appropriate.
- Output valid JSON only.

Schema:

{
  "highlights": string[],

  "resumeEnhancements": {
    "summary": string,

    "skills": {
      "category": "value"
    },

    "project_bullets": {
      "projectName": string[]
    }
  }
}
`;
}
