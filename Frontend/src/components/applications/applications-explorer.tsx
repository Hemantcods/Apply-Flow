"use client";

import { Eye, Search, SlidersHorizontal, Sparkles, X } from "lucide-react";
import { useMemo, useState } from "react";

import { ApplicationPreviewDialog } from "@/components/applications/application-preview-dialog";
import { StatusBadge } from "@/components/applications/status-badge";
import { CompanyMark } from "@/components/brand/company-mark";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { applicationStatusMeta } from "@/lib/constants";
import { formatDateTime, timeAgo } from "@/lib/format";
import type { Application, ApplicationStatus, Candidate } from "@/types";

const PAGE_SIZE = 12;

export function ApplicationsExplorer({
  data,
  candidate,
}: {
  data: Application[];
  candidate: Candidate;
}) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<"all" | ApplicationStatus>("all");
  const [company, setCompany] = useState("all");
  const [sort, setSort] = useState<"newest" | "oldest">("newest");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<Application | null>(null);

  const companies = useMemo(
    () => Array.from(new Set(data.map((app) => app.company))).sort(),
    [data],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const result = data.filter((app) => {
      if (status !== "all" && app.status !== status) return false;
      if (company !== "all" && app.company !== company) return false;
      if (!q) return true;
      return (
        app.jobTitle.toLowerCase().includes(q) ||
        app.company.toLowerCase().includes(q) ||
        app.recruiterName.toLowerCase().includes(q) ||
        app.recruiterEmail.toLowerCase().includes(q)
      );
    });

    return result.sort((a, b) => {
      const diff = +new Date(a.sentAt) - +new Date(b.sentAt);
      return sort === "newest" ? -diff : diff;
    });
  }, [data, query, status, company, sort]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, totalPages);
  const rows = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);
  const hasFilters = query !== "" || status !== "all" || company !== "all";

  function reset() {
    setQuery("");
    setStatus("all");
    setCompany("all");
    setSort("newest");
    setPage(1);
  }

  return (
    <div className="rounded-[2px] border border-border bg-card">
      <div className="flex flex-col gap-3 border-b border-border p-4 lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setPage(1);
            }}
            placeholder="Search role, company, or recruiter"
            className="pl-9"
            aria-label="Search applications"
          />
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          <Select
            value={status}
            onChange={(event) => {
              setStatus(event.target.value as typeof status);
              setPage(1);
            }}
            aria-label="Filter by status"
          >
            <option value="all">All statuses</option>
            {Object.entries(applicationStatusMeta).map(([value, meta]) => (
              <option key={value} value={value}>
                {meta.label}
              </option>
            ))}
          </Select>

          <Select
            value={company}
            onChange={(event) => {
              setCompany(event.target.value);
              setPage(1);
            }}
            aria-label="Filter by company"
          >
            <option value="all">All companies</option>
            {companies.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </Select>

          <Select
            value={sort}
            onChange={(event) => setSort(event.target.value as typeof sort)}
            aria-label="Sort order"
            className="col-span-2 sm:col-span-1"
          >
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
          </Select>
        </div>

        {hasFilters ? (
          <Button variant="ghost" size="sm" onClick={reset} className="shrink-0">
            <X />
            Clear
          </Button>
        ) : (
          <span className="hidden shrink-0 items-center gap-1.5 text-[11px] text-muted-foreground lg:flex">
            <SlidersHorizontal className="size-3.5" />
            {data.length} total
          </span>
        )}
      </div>

      <div className="flex items-center justify-between border-b border-border/70 bg-muted/25 px-5 py-2.5 text-[11px] text-muted-foreground">
        <span>
          <span className="font-medium text-foreground">{filtered.length}</span>{" "}
          applications · {filtered.filter((app) => app.tailored).length} tailored ·{" "}
          {filtered.filter((app) => app.status !== "failed").length} delivered
        </span>
        <span className="hidden sm:block">
          Page {current} of {totalPages}
        </span>
      </div>

      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead>Role</TableHead>
            <TableHead className="hidden lg:table-cell">Recruiter</TableHead>
            <TableHead className="hidden sm:table-cell">Resume</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="hidden md:table-cell">Sent</TableHead>
            <TableHead className="w-12" />
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((app) => (
            <TableRow
              key={app.id}
              tabIndex={0}
              className="cursor-pointer"
              onClick={() => setSelected(app)}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  setSelected(app);
                }
              }}
            >
              <TableCell>
                <div className="flex items-center gap-3">
                  <CompanyMark name={app.company} color={app.companyColor} />
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-medium text-foreground">
                      {app.jobTitle}
                    </p>
                    <p className="truncate text-[11px] text-muted-foreground">
                      {app.company} — {app.location}
                    </p>
                  </div>
                </div>
              </TableCell>

              <TableCell className="hidden lg:table-cell">
                <p className="text-[13px]">{app.recruiterName}</p>
                <p className="truncate text-[11px] text-muted-foreground">
                  {app.recruiterEmail}
                </p>
              </TableCell>

              <TableCell className="hidden sm:table-cell">
                <Badge variant={app.tailored ? "secondary" : "muted"}>
                  {app.tailored ? <Sparkles className="size-3" /> : null}
                  {app.tailored ? "Tailored" : "Base"}
                </Badge>
              </TableCell>

              <TableCell>
                <StatusBadge status={app.status} />
              </TableCell>

              <TableCell className="hidden md:table-cell">
                <p className="text-[13px]">{timeAgo(app.sentAt)}</p>
                <p className="text-[11px] text-muted-foreground">
                  {formatDateTime(app.sentAt)}
                </p>
              </TableCell>

              <TableCell>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Preview ${app.jobTitle} at ${app.company}`}
                  onClick={(event) => {
                    event.stopPropagation();
                    setSelected(app);
                  }}
                  className="text-muted-foreground"
                >
                  <Eye />
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      {rows.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 px-6 py-16 text-center">
          <span className="flex size-11 items-center justify-center border border-border bg-muted text-muted-foreground">
            <Search className="size-5" />
          </span>
          <div>
            <p className="text-[13px] font-medium text-foreground">
              No applications match these filters
            </p>
            <p className="mt-1 text-[13px] text-muted-foreground">
              Try a different search, status, or company.
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={reset}>
            Clear filters
          </Button>
        </div>
      ) : null}

      <div className="flex flex-col items-center justify-between gap-3 border-t border-border px-5 py-3 sm:flex-row">
        <p className="text-[11px] text-muted-foreground">
          Showing {rows.length === 0 ? 0 : (current - 1) * PAGE_SIZE + 1}–
          {(current - 1) * PAGE_SIZE + rows.length} of {filtered.length}
        </p>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={current <= 1}
            onClick={() => setPage((value) => Math.max(1, value - 1))}
          >
            Previous
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={current >= totalPages}
            onClick={() => setPage((value) => Math.min(totalPages, value + 1))}
          >
            Next
          </Button>
        </div>
      </div>

      {selected ? (
        <ApplicationPreviewDialog
          application={selected}
          candidate={candidate}
          onClose={() => setSelected(null)}
        />
      ) : null}
    </div>
  );
}
