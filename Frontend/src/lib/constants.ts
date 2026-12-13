import {
  LayoutDashboard,
  Radar,
  BriefcaseBusiness,
  FileText,
  Mail,
  Settings,
  type LucideIcon,
} from "lucide-react";

import type { ApplicationStatus, JobStatus, ScrapeStatus } from "@/types";

export { SESSION_COOKIE } from "@/lib/session-cookie";

export const APP_NAME = "ApplyFlow";

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
}

export const navItems: NavItem[] = [
  { label: "Overview", href: "/dashboard", icon: LayoutDashboard },
  { label: "Scrape", href: "/dashboard/scrape", icon: Radar },
  { label: "Jobs", href: "/dashboard/jobs", icon: BriefcaseBusiness },
  { label: "Applications", href: "/dashboard/applications", icon: Mail },
  { label: "Resume", href: "/dashboard/candidates", icon: FileText },
  { label: "Settings", href: "/dashboard/settings", icon: Settings },
];

interface StatusMeta {
  label: string;
  className: string;
  dot: string;
}

export const applicationStatusMeta: Record<ApplicationStatus, StatusMeta> = {
  sent: {
    label: "Sent",
    className: "border-airmail/25 bg-airmail/10 text-airmail",
    dot: "bg-airmail",
  },
  opened: {
    label: "Opened",
    className: "border-brass/25 bg-brass/10 text-brass",
    dot: "bg-brass",
  },
  replied: {
    label: "Replied",
    className: "border-primary/25 bg-primary/10 text-primary",
    dot: "bg-primary",
  },
  interview: {
    label: "Interview",
    className: "border-warning/30 bg-warning/10 text-warning",
    dot: "bg-warning",
  },
  offer: {
    label: "Offer",
    className: "border-success/30 bg-success/10 text-success",
    dot: "bg-success",
  },
  rejected: {
    label: "Rejected",
    className: "border-border bg-muted text-muted-foreground",
    dot: "bg-muted-foreground",
  },
  failed: {
    label: "Failed",
    className: "border-destructive/30 bg-destructive/10 text-destructive",
    dot: "bg-destructive",
  },
};

export const jobStatusMeta: Record<JobStatus, StatusMeta> = {
  new: {
    label: "New",
    className: "border-primary/25 bg-primary/10 text-primary",
    dot: "bg-primary",
  },
  applied: {
    label: "Applied",
    className: "border-success/30 bg-success/10 text-success",
    dot: "bg-success",
  },
  shortlisted: {
    label: "Shortlisted",
    className: "border-warning/30 bg-warning/10 text-warning",
    dot: "bg-warning",
  },
  ignored: {
    label: "Ignored",
    className: "border-border bg-muted text-muted-foreground",
    dot: "bg-muted-foreground",
  },
};

export const scrapeStatusMeta: Record<ScrapeStatus, StatusMeta> = {
  completed: {
    label: "Completed",
    className: "border-success/30 bg-success/10 text-success",
    dot: "bg-success",
  },
  running: {
    label: "Running",
    className: "border-airmail/25 bg-airmail/10 text-airmail",
    dot: "bg-airmail",
  },
  queued: {
    label: "Queued",
    className: "border-border bg-muted text-muted-foreground",
    dot: "bg-muted-foreground",
  },
  failed: {
    label: "Failed",
    className: "border-destructive/30 bg-destructive/10 text-destructive",
    dot: "bg-destructive",
  },
};
