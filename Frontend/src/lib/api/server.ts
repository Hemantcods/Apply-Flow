import { cookies } from "next/headers";

import { SESSION_COOKIE } from "@/lib/session-cookie";

/**
 * Server-side access to the ApplyFlow backend.
 *
 * Every server component, route handler and server action talks to the backend
 * through here so the httpOnly `applyflow_session` cookie is forwarded exactly
 * once and the `{ success, data, meta }` envelope is unwrapped in one place.
 */

export const BACKEND_URL = (
  process.env.BACKEND_URL || "http://localhost:4000"
).replace(/\/+$/, "");

export const API_PREFIX = "/api/v1";

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: unknown;

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

interface ApiEnvelope<T> {
  success?: boolean;
  data?: T;
  meta?: unknown;
  error?: { code?: string; message?: string; details?: unknown };
}

export interface BackendResult<T> {
  data: T;
  meta: unknown;
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

async function sessionCookieHeader(): Promise<string | undefined> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return undefined;
  return `${SESSION_COOKIE}=${encodeURIComponent(token)}`;
}

function buildUrl(path: string): string {
  const suffix = path.startsWith("/") ? path : `/${path}`;
  return `${BACKEND_URL}${API_PREFIX}${suffix}`;
}

async function requestHeaders(init?: HeadersInit): Promise<Headers> {
  const headers = new Headers(init);
  headers.set("Accept", "application/json");

  const cookie = await sessionCookieHeader();
  if (cookie) headers.set("Cookie", cookie);

  if (process.env.BACKEND_API_TOKEN) {
    headers.set("Authorization", `Bearer ${process.env.BACKEND_API_TOKEN}`);
  }

  return headers;
}

/** Fetch and unwrap the envelope, keeping `data` and `meta` separate. */
export async function backendFetchFull<T>(
  path: string,
  init: RequestInit = {},
): Promise<BackendResult<T>> {
  let response: Response;
  try {
    response = await fetch(buildUrl(path), {
      ...init,
      headers: await requestHeaders(init.headers),
      cache: "no-store",
    });
  } catch (cause) {
    throw new ApiError(
      503,
      "BACKEND_UNREACHABLE",
      `Could not reach the ApplyFlow backend at ${BACKEND_URL}`,
      cause,
    );
  }

  if (response.status === 204) {
    return { data: undefined as T, meta: undefined };
  }

  let payload: ApiEnvelope<T> | null = null;
  try {
    payload = (await response.json()) as ApiEnvelope<T>;
  } catch {
    payload = null;
  }

  if (!response.ok || payload?.success === false) {
    const error = payload?.error;
    throw new ApiError(
      response.status,
      error?.code || "REQUEST_FAILED",
      error?.message || `Request failed with status ${response.status}`,
      error?.details,
    );
  }

  return { data: payload?.data as T, meta: payload?.meta };
}

/** Fetch and return only the `data` payload. */
export async function backendFetch<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const { data } = await backendFetchFull<T>(path, init);
  return data;
}

/**
 * Cookie-only session check used by the dashboard gate.
 *
 * The optional static bearer token is deliberately NOT sent here: if it were,
 * `/auth/me` would always succeed and every visit would look authenticated.
 */
export async function verifySession(): Promise<boolean> {
  const cookie = await sessionCookieHeader();
  if (!cookie) return false;

  try {
    const response = await fetch(buildUrl("/auth/me"), {
      headers: { Cookie: cookie, Accept: "application/json" },
      cache: "no-store",
    });
    return response.ok;
  } catch {
    return false;
  }
}
