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
  parsedAt?: string | null;
  updatedAt?: string | null;
}

export interface Application {
  id: string;
  batchId: string | null;
  resumeId: string | null;
  jobId: string | null;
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
  error?: string | null;
  createdAt?: string | null;
  updatedAt?: string | null;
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
  jobSummary?: string;
  scrapeJobId?: string;
  createdAt?: string | null;
  updatedAt?: string | null;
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
  database: "ok" | "error";
  lastCheckedAt: string;
  version: string;
  uptimeSeconds: number;
}

export interface ApiMeta {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface Paginated<T> {
  items: T[];
  meta: ApiMeta;
}

export interface PipelineStats {
  postsScanned: number;
  activeJobs: number;
  tailoredResumes: number;
  emailsSent: number;
  replies: number;
}

export interface DashboardSummary {
  stats: DashboardStats;
  system: SystemStatus;
  pipeline: PipelineStats;
}

export interface TailoredResume {
  id: string;
  applicationId: string | null;
  jobTitle: string;
  company: string;
  summary: string;
  matchedSkills: string[];
  fileName: string;
  createdAt: string | null;
}

export interface CandidateStats {
  tailored: number;
  base: number;
  avgMatchedSkills: number;
}

export interface JobStats {
  total: number;
  withEmail: number;
  applied: number;
  new: number;
  shortlisted: number;
  ignored: number;
  scrapeJobs: number;
}

export interface ScrapeJobStats {
  runs: number;
  postsScanned: number;
  postsKept: number;
  jobsCreated: number;
  avgDurationMs: number;
}

export type ScrapeJobStatus =
  | "queued"
  | "scraping"
  | "filtering"
  | "ready_for_review"
  | "extracting"
  | "completed"
  | "failed"
  | "cancelled";

export interface ScrapeJobApi {
  id: string;
  query: string;
  status: ScrapeJobStatus;
  stage: string;
  progress: number;
  options: {
    maxPosts: number;
    postedWithinHours: number;
    requireEmail: boolean;
    autoProcess: boolean;
  };
  counts: {
    found: number;
    kept: number;
    withEmail: number;
    processed: number;
    jobsCreated: number;
    failed: number;
  };
  durationMs: number | null;
  error: string | null;
  startedAt: string | null;
  finishedAt: string | null;
  createdAt: string | null;
  updatedAt: string | null;
}

export type ApplicationBatchStatus =
  | "pending"
  | "processing"
  | "completed"
  | "failed"
  | "cancelled";

export interface ApplicationBatch {
  id: string;
  status: ApplicationBatchStatus;
  mode: "dry_run" | "live";
  totalJobs: number;
  counts: {
    processed: number;
    sent: number;
    failed: number;
    skipped: number;
  };
  progress: number;
  error: string | null;
  startedAt: string | null;
  finishedAt: string | null;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface ApplicationStatsResponse {
  stats: DashboardStats;
  funnel: FunnelStage[];
}

export interface SystemSettings {
  dryRunDefault: boolean;
  maxApplications: number;
  dailyCap: number;
  blockedDomains: string[];
  senderEmail: string;
  llmProvider: string;
  llmModel: string;
  linkedinSession: {
    connected: boolean;
    expiresAt: string | null;
    lastCheckedAt: string;
  };
}
