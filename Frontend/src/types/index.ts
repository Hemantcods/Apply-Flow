export type ApplicationStatus =
  | "sent"
  | "opened"
  | "replied"
  | "interview"
  | "offer"
  | "rejected"
  | "failed";

export type JobStatus = "new" | "applied" | "shortlisted" | "ignored";

export type ScrapeStatus = "completed" | "running" | "failed" | "queued";

export type ActivityType =
  | "sent"
  | "reply"
  | "interview"
  | "tailor"
  | "scrape";

export interface ExperienceItem {
  role: string;
  company: string;
  period: string;
  location: string;
  bullets: string[];
}

export interface ProjectItem {
  name: string;
  tech: string;
  summary: string;
  bullets: string[];
}

export interface SkillGroup {
  category: string;
  items: string[];
}

export interface Candidate {
  id: string;
  name: string;
  headline: string;
  email: string;
  phone: string;
  location: string;
  linkedin: string;
  website: string;
  summary: string;
  skills: SkillGroup[];
  experience: ExperienceItem[];
  projects: ProjectItem[];
  education: { school: string; degree: string; period: string }[];
  certifications: string[];
}

export interface Application {
  id: string;
  resumeId: string;
  jobTitle: string;
  company: string;
  companyColor: string;
  recruiterName: string;
  recruiterEmail: string;
  location: string;
  employmentType: string;
  salary: string;
  status: ApplicationStatus;
  sentAt: string;
  repliedAt: string | null;
  tailored: boolean;
  emailSubject: string;
  emailBody: string;
  tailoredSummary: string;
  matchedSkills: string[];
  jobSummary: string;
  sourceUrl: string;
}

export interface Job {
  id: string;
  title: string;
  company: string;
  companyColor: string;
  location: string;
  employmentType: string;
  experience: string;
  salary: string;
  skills: string[];
  recruiterName: string;
  recruiterEmail: string;
  postedAt: string;
  source: string;
  status: JobStatus;
  sourceUrl: string;
}

export interface ScrapeRun {
  id: string;
  query: string;
  status: ScrapeStatus;
  postsFound: number;
  postsKept: number;
  jobsCreated: number;
  startedAt: string;
  duration: string;
  error?: string;
}

export interface Activity {
  id: string;
  type: ActivityType;
  title: string;
  description: string;
  at: string;
  applicationId?: string;
}

export interface ChartPoint {
  date: string;
  label: string;
  sent: number;
  replies: number;
}

export interface FunnelStage {
  label: string;
  value: number;
  color: string;
}

export interface DashboardStats {
  totalApplications: number;
  emailsSent: number;
  tailoredResumes: number;
  replies: number;
  interviews: number;
  offers: number;
  failed: number;
  replyRate: number;
  tailoredRate: number;
  activeJobs: number;
  postsScanned: number;
}

export interface SystemStatus {
  linkedin: "connected" | "expired" | "missing";
  gmail: "connected" | "error";
  ai: "operational" | "degraded";
  lastCheckedAt: string;
}
