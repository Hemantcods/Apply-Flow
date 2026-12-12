import { Request, Response } from "express";

export interface PageMeta extends Record<string, unknown> {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface Pagination {
  page: number;
  pageSize: number;
  skip: number;
  limit: number;
  sort: Record<string, 1 | -1>;
}

const MAX_PAGE_SIZE = 100;
const DEFAULT_PAGE_SIZE = 20;

/**
 * Parse `?page=&pageSize=&sort=` plus a small allowlist of sortable fields.
 */
export function parsePagination(
  req: Request,
  allowedSortFields: string[],
  defaultSortField = "createdAt",
): Pagination {
  const rawPage = Number(req.query.page);
  const rawPageSize = Number(req.query.pageSize);

  const page =
    Number.isFinite(rawPage) && rawPage > 0 ? Math.floor(rawPage) : 1;
  const requestedSize =
    Number.isFinite(rawPageSize) && rawPageSize > 0
      ? Math.floor(rawPageSize)
      : DEFAULT_PAGE_SIZE;
  const pageSize = Math.min(requestedSize, MAX_PAGE_SIZE);

  const sortField = parseSort(req.query.sort, allowedSortFields, defaultSortField);
  const direction = rawSortDirection(req.query.sort);

  return {
    page,
    pageSize,
    skip: (page - 1) * pageSize,
    limit: pageSize,
    sort: { [sortField]: direction },
  };
}

function rawSortDirection(sort: unknown): 1 | -1 {
  if (typeof sort === "string" && sort.startsWith("-")) return -1;
  return 1;
}

function parseSort(
  sort: unknown,
  allowed: string[],
  fallback: string,
): string {
  if (typeof sort !== "string" || !sort.trim()) return fallback;
  const cleaned = sort.startsWith("-") ? sort.slice(1) : sort;
  if (allowed.includes(cleaned)) return cleaned;
  return fallback;
}

export function pageMeta(total: number, page: number, pageSize: number): PageMeta {
  return {
    page,
    pageSize,
    total,
    totalPages: pageSize > 0 ? Math.ceil(total / pageSize) : 0,
  };
}

export function ok<T>(
  res: Response,
  data: T,
  status = 200,
  meta?: Record<string, unknown>,
): void {
  const body: Record<string, unknown> = { success: true, data };
  if (meta) body.meta = meta;
  res.status(status).json(body);
}

export function paginated<T>(
  res: Response,
  items: T[],
  total: number,
  pagination: Pagination,
): void {
  ok(res, items, 200, pageMeta(total, pagination.page, pagination.pageSize));
}

export function noContent(res: Response): void {
  res.status(204).send();
}

/** Parse an optional ISO date range. Returns undefined when neither bound is set. */
export function parseDateRange(
  req: Request,
  field: string,
): Record<string, Date> | undefined {
  const from = parseDate(req.query.from);
  const to = parseDate(req.query.to);
  if (!from && !to) return undefined;

  const range: Record<string, Date> = {};
  if (from) range.$gte = from;
  if (to) range.$lte = to;
  return { [field]: range } as unknown as Record<string, Date>;
}

export function parseDate(value: unknown): Date | undefined {
  if (typeof value !== "string" || !value.trim()) return undefined;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

export function parseBoolean(value: unknown): boolean | undefined {
  if (typeof value === "boolean") return value;
  if (typeof value !== "string") return undefined;
  if (["1", "true", "yes"].includes(value.toLowerCase())) return true;
  if (["0", "false", "no"].includes(value.toLowerCase())) return false;
  return undefined;
}

export function parseString(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed.length ? trimmed : undefined;
}

export function parseNumber(value: unknown): number | undefined {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : undefined;
  }
  return undefined;
}
