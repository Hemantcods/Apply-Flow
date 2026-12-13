import nodemailer from "nodemailer";
import { env } from "../../config/env";
import { AppError } from "../../utils/AppError";

type CandidateLike = {
  name?: string | null;
  email?: string | null;
  phone?: string | null;
  linkedin?: string | null;
  location?: string | null;
  experienceYears?: string | null;
};

type JobLike = {
  title?: string | null;
  companyName?: string | null;
  recruiterName?: string | null;
  location?: string | null;
  postUrl?: string | null;
  skills?: string[];
};

export interface BuiltEmail {
  subject: string;
  text: string;
  html: string;
}

let transporter: ReturnType<typeof nodemailer.createTransport> | null = null;

function getTransporter(): ReturnType<typeof nodemailer.createTransport> {
  if (!env.GMAIL_USER_ID || !env.GMAIL_PASSWORD) {
    throw new AppError(
      "Gmail is not configured. Set GMAIL_USER and GMAIL_PASS.",
      503,
      "GMAIL_NOT_CONFIGURED",
    );
  }
  if (!transporter) {
    transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: env.GMAIL_USER_ID,
        pass: env.GMAIL_PASSWORD,
      },
    });
  }
  return transporter;
}

export function buildApplicationEmail(
  candidate: CandidateLike,
  job: JobLike,
  highlights: string[],
): BuiltEmail {
  const company = job.companyName || "the company";
  const role = job.title || "the role";
  const name = candidate.name || "Candidate";
  const recruiter = job.recruiterName || "there";

  const subject = `Application: ${role} at ${company} — ${name}`;

  const highlightLines = highlights
    .filter((line) => typeof line === "string" && line.trim())
    .map((line) => `- ${line.trim()}`);

  const text = [
    `Hi ${recruiter},`,
    "",
    "Hope you are doing well.",
    "",
    `I came across your LinkedIn post and would like to submit my profile for the ${role} position at ${company}.`,
    "",
    highlightLines.length ? "Relevant experience:" : "",
    ...highlightLines,
    "",
    `Name: ${name}`,
    candidate.email ? `Email: ${candidate.email}` : "",
    candidate.phone ? `Phone: ${candidate.phone}` : "",
    candidate.location ? `Location: ${candidate.location}` : "",
    candidate.linkedin ? `LinkedIn: ${candidate.linkedin}` : "",
    job.postUrl ? `Post: ${job.postUrl}` : "",
    "",
    "Please find my tailored resume attached for your review.",
    "",
    "Looking forward to hearing from you.",
    "",
    "Regards,",
    name,
  ]
    .filter((line) => line !== "")
    .join("\n");

  return {
    subject,
    text,
    html: buildHtml(candidate, job, highlights),
  };
}

function buildHtml(
  candidate: CandidateLike,
  job: JobLike,
  highlights: string[],
): string {
  return `
    <p>Hi ${escapeHtml(job.recruiterName || "Recruiter")},</p>
    <p>Hope you are doing well.</p>
    <p>
      I came across your LinkedIn post and would like to submit my profile
      for the ${escapeHtml(job.title || "role")} position.
    </p>
    ${candidateDetailsTable(candidate)}
    ${jobDescriptionTable(job)}
    ${relevantExperienceBox(highlights)}
    <p>Please find my resume attached for your review.</p>
    <p>Looking forward to hearing from you.</p>
    <p>
      Regards,<br/>
      ${escapeHtml(candidate.name || "Candidate")}<br/>
      ${escapeHtml(candidate.email || "")}<br/>
      ${escapeHtml(candidate.phone || "")}
    </p>
  `;
}

function createRow(label: string, value: string | null | undefined) {
  if (!value) return "";
  return `
    <tr>
      <td style="padding:8px;font-weight:bold;width:180px;border-bottom:1px solid #eee;">
        ${escapeHtml(label)}
      </td>
      <td style="padding:8px;border-bottom:1px solid #eee;">
        ${value}
      </td>
    </tr>
  `;
}

function candidateDetailsTable(candidate: CandidateLike) {
  return `
    <div style="margin:20px 0;">
      <div style="color:#1976d2;font-size:16px;font-weight:bold;margin-bottom:10px;">
        CANDIDATE DETAILS
      </div>
      <table style="width:100%;border-collapse:collapse;font-family:Arial,sans-serif;border-left:4px solid #1976d2;padding-left:10px;">
        ${createRow("Full Name", escapeHtml(candidate.name || ""))}
        ${createRow(
          "Email Address",
          candidate.email
            ? `<a href="mailto:${escapeHtml(candidate.email)}">${escapeHtml(candidate.email)}</a>`
            : null,
        )}
        ${createRow("Phone", escapeHtml(candidate.phone || ""))}
        ${createRow(
          "LinkedIn",
          candidate.linkedin
            ? `<a href="${escapeHtml(candidate.linkedin)}">${escapeHtml(candidate.linkedin)}</a>`
            : null,
        )}
        ${createRow("Current Location", escapeHtml(candidate.location || ""))}
        ${createRow("Total Experience", escapeHtml(candidate.experienceYears || ""))}
      </table>
    </div>
  `;
}

function jobDescriptionTable(job: JobLike) {
  const rows = [
    createRow("Position", escapeHtml(job.title || "")),
    createRow("Posted By", escapeHtml(job.recruiterName || "")),
    createRow(
      "Post Link",
      job.postUrl
        ? `<a href="${escapeHtml(job.postUrl)}">View on LinkedIn</a>`
        : null,
    ),
    createRow("Location", escapeHtml(job.location || "")),
  ]
    .filter(Boolean)
    .join("");

  if (!rows) return "";

  return `
    <div style="background:#f8f8f8;border-left:4px solid #666;padding:15px;margin:20px 0;">
      <div style="font-weight:bold;font-size:16px;margin-bottom:10px;">
        JOB DESCRIPTION (AS PER LINKEDIN POST)
      </div>
      <table style="width:100%;border-collapse:collapse;font-family:Arial,sans-serif;">
        ${rows}
      </table>
    </div>
  `;
}

function relevantExperienceBox(points: string[]) {
  if (!points.length) return "";
  return `
    <div style="background:#eaf7e8;border-left:4px solid #28a745;padding:15px;margin:20px 0;">
      <div style="color:#28a745;font-weight:bold;margin-bottom:10px;">
        RELEVANT EXPERIENCE (TAILORED TO THIS ROLE)
      </div>
      <ul style="margin:0;padding-left:20px;">
        ${points
          .map((point) => `<li style="margin-bottom:8px;">${escapeHtml(point)}</li>`)
          .join("")}
      </ul>
    </div>
  `;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export interface SendEmailInput {
  to: string;
  subject: string;
  text?: string;
  html?: string;
  attachmentPath?: string | null;
  attachmentName?: string;
  dryRun?: boolean;
}

export async function sendEmail(input: SendEmailInput): Promise<{
  messageId: string;
  dryRun: boolean;
}> {
  if (input.dryRun) {
    return { messageId: "dry-run", dryRun: true };
  }

  const mailer = getTransporter();
  const info = await mailer.sendMail({
    from: env.SENDER_EMAIL || env.GMAIL_USER_ID,
    to: input.to,
    subject: input.subject,
    text: input.text,
    html: input.html,
    attachments: input.attachmentPath
      ? [
          {
            filename: input.attachmentName || "Resume.docx",
            path: input.attachmentPath,
          },
        ]
      : undefined,
  });

  return { messageId: info.messageId || "sent", dryRun: false };
}

export async function sendTestEmail(to: string): Promise<{ sent: boolean; messageId: string }> {
  const result = await sendEmail({
    to,
    subject: "ApplyFlow test email",
    text: "This is a test email from ApplyFlow. Your Gmail sender is configured correctly.",
    html: "<p>This is a test email from <strong>ApplyFlow</strong>. Your Gmail sender is configured correctly.</p>",
  });
  return { sent: true, messageId: result.messageId };
}
