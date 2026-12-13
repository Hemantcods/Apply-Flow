import type {
  Activity,
  Application,
  ApplicationBatch,
  ApplicationStatsResponse,
  Candidate,
  CandidateStats,
  ChartPoint,
  DashboardSummary,
  FunnelStage,
  Job,
  JobStats,
  Paginated,
  ScrapeJobApi,
  ScrapeJobStats,
  ScrapeRun,
  SystemSettings,
  SystemStatus,
  TailoredResume,
} from "@/types";

import { formatDurationMs } from "@/lib/format";
import {
  ApiError,
  backendFetch,
  backendFetchFull,
  isApiError,
} from "@/lib/api/server";

type QueryValue = string | number | boolean | null | undefined;

function query(path: string, params: Record<string, QueryValue> = {}): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === "") continue;
    search.set(key, String(value));
  }
  const qs = search.toString();
  return qs ? `${path}?${qs}` : path;
}

async function paginated<T>(
  path: string,
  params: Record<string, QueryValue>,
): Promise<Paginated<T>> {
  const { data, meta } = await backendFetchFull<T[]>(query(path, params));
  const raw = (meta || {}) as Partial<{
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  }>;
  const items = Array.isArray(data) ? data : [];
  const pageSize = raw.pageSize ?? items.length;
  const total = raw.total ?? items.length;
  return {
    items,
    meta: {
      page: raw.page ?? 1,
      pageSize,
      total,
      totalPages: raw.totalPages ?? (pageSize ? Math.ceil(total / pageSize) : 0),
    },
  };
}

// ---------------------------------------------------------------------------
// Dashboard
// ---------------------------------------------------------------------------

export function getDashboardSummary(): Promise<DashboardSummary> {
  return backendFetch<DashboardSummary>("/dashboard/summary");
}

export function getTimeseries(days = 14): Promise<ChartPoint[]> {
  return backendFetch<ChartPoint[]>(query("/dashboard/timeseries", { days }));
}

export function getFunnel(): Promise<FunnelStage[]> {
  return backendFetch<FunnelStage[]>("/dashboard/funnel");
}

export function getActivity(limit = 8): Promise<Activity[]> {
  return backendFetch<Activity[]>(query("/dashboard/activity", { limit }));
}

export function getTopCompanies(
  limit = 6,
): Promise<{ name: string; count: number; color: string }[]> {
  return backendFetch<{ name: string; count: number; color: string }[]>(
    query("/dashboard/top-companies", { limit }),
  );
}

// ---------------------------------------------------------------------------
// Candidate
// ---------------------------------------------------------------------------

export async function getCandidate(): Promise<Candidate | null> {
  try {
    return await backendFetch<Candidate>("/candidate");
  } catch (error) {
    if (isApiError(error) && error.status === 404) return null;
    throw error;
  }
}

export function getCandidateStats(): Promise<CandidateStats> {
  return backendFetch<CandidateStats>("/candidate/stats");
}

export function getTailoredResumes(limit = 5): Promise<TailoredResume[]> {
  return backendFetch<TailoredResume[]>(
    query("/candidate/resumes/tailored", { limit }),
  );
}

// ---------------------------------------------------------------------------
// System
// ---------------------------------------------------------------------------

export function getSystemStatus(): Promise<SystemStatus> {
  return backendFetch<SystemStatus>("/system/status");
}

export function getSystemSettings(): Promise<SystemSettings> {
  return backendFetch<SystemSettings>("/system/settings");
}

// ---------------------------------------------------------------------------
// Jobs
// ---------------------------------------------------------------------------

export interface JobListParams {
  page?: number;
  pageSize?: number;
  sort?: string;
  q?: string;
  status?: string;
  company?: string;
  employmentType?: string;
  hasEmail?: boolean;
  scrapeJobId?: string;
}

export function getJobs(params: JobListParams = {}): Promise<Paginated<Job>> {
  return paginated<Job>("/jobs", { ...params });
}

export function getJobStats(): Promise<JobStats> {
  return backendFetch<JobStats>("/jobs/stats");
}

// ---------------------------------------------------------------------------
// Applications
// ---------------------------------------------------------------------------

export interface ApplicationListParams {
  page?: number;
  pageSize?: number;
  sort?: string;
  q?: string;
  status?: string;
  company?: string;
}

export function getApplications(
  params: ApplicationListParams = {},
): Promise<Paginated<Application>> {
  return paginated<Application>("/applications", { ...params });
}

export function getApplicationStats(): Promise<ApplicationStatsResponse> {
  return backendFetch<ApplicationStatsResponse>("/applications/stats");
}

// ---------------------------------------------------------------------------
// Scrape jobs
// ---------------------------------------------------------------------------

export interface ScrapeListParams {
  page?: number;
  pageSize?: number;
  sort?: string;
  q?: string;
  status?: string;
}

export function getScrapeJobs(
  params: ScrapeListParams = {},
): Promise<Paginated<ScrapeJobApi>> {
  return paginated<ScrapeJobApi>("/scrape-jobs", { ...params });
}

export function getScrapeJobStats(days = 7): Promise<ScrapeJobStats> {
  return backendFetch<ScrapeJobStats>(query("/scrape-jobs/stats", { days }));
}

// ---------------------------------------------------------------------------
// Application batches
// ---------------------------------------------------------------------------

export function getApplicationBatch(id: string): Promise<ApplicationBatch> {
  return backendFetch<ApplicationBatch>(`/application-batches/${id}`);
}

// ---------------------------------------------------------------------------
// Adapters
// ---------------------------------------------------------------------------

const SCRAPE_STATUS_MAP: Record<ScrapeJobApi["status"], ScrapeRun["status"]> = {
  queued: "queued",
  scraping: "running",
  filtering: "running",
  ready_for_review: "running",
  extracting: "running",
  completed: "completed",
  failed: "failed",
  cancelled: "failed",
};

/** Adapt the richer scrape-job DTO to the `ScrapeRun` shape the UI renders. */
export function toScrapeRun(job: ScrapeJobApi): ScrapeRun {
  return {
    id: job.id,
    query: job.query,
    status: SCRAPE_STATUS_MAP[job.status] ?? "queued",
    postsFound: job.counts.found,
    postsKept: job.counts.kept,
    jobsCreated: job.counts.jobsCreated,
    startedAt: job.startedAt || job.createdAt || new Date().toISOString(),
    duration: formatDurationMs(job.durationMs),
    error: job.error || undefined,
  };
}

export function emptyStats(): DashboardSummary["stats"] {
  return {
    totalApplications: 0,
    emailsSent: 0,
    tailoredResumes: 0,
    replies: 0,
    interviews: 0,
    offers: 0,
    failed: 0,
    replyRate: 0,
    tailoredRate: 0,
    activeJobs: 0,
    postsScanned: 0,
  };
}

export { ApiError };
