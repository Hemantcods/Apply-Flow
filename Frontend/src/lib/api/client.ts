"use client";

/**
 * Browser-side access to the backend through the Next.js BFF.
 *
 * The browser only ever calls same-origin endpoints:
 *   - `/api/backend/*` for data (cookie forwarded server-side)
 *   - `/api/auth/*` for the session
 * so the httpOnly session cookie never has to be readable from JS.
 */

const BACKEND_PROXY = "/api/backend";

export class ClientApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: unknown;

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.name = "ClientApiError";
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

function proxyUrl(path: string): string {
  const suffix = path.startsWith("/") ? path : `/${path}`;
  return `${BACKEND_PROXY}${suffix}`;
}

async function toError(response: Response): Promise<ClientApiError> {
  let payload: ApiEnvelope<unknown> | null = null;
  try {
    payload = (await response.json()) as ApiEnvelope<unknown>;
  } catch {
    payload = null;
  }
  const error = payload?.error;
  return new ClientApiError(
    response.status,
    error?.code || "REQUEST_FAILED",
    error?.message || `Request failed with status ${response.status}`,
    error?.details,
  );
}

export interface ClientResult<T> {
  data: T;
  meta: unknown;
}

export async function apiRequestFull<T>(
  path: string,
  init: RequestInit = {},
): Promise<ClientResult<T>> {
  const response = await fetch(proxyUrl(path), {
    ...init,
    credentials: "same-origin",
    headers: {
      Accept: "application/json",
      ...(init.headers as Record<string, string> | undefined),
    },
  });

  if (response.status === 204) {
    return { data: undefined as T, meta: undefined };
  }

  if (!response.ok) throw await toError(response);

  const payload = (await response.json()) as ApiEnvelope<T>;
  if (payload?.success === false) throw await toError(response);
  return { data: payload?.data as T, meta: payload?.meta };
}

export async function apiRequest<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const { data } = await apiRequestFull<T>(path, init);
  return data;
}

export function getJson<T>(path: string): Promise<T> {
  return apiRequest<T>(path, { method: "GET" });
}

export function postJson<T>(
  path: string,
  body?: unknown,
  headers?: Record<string, string>,
): Promise<T> {
  return apiRequest<T>(path, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

export function patchJson<T>(path: string, body: unknown): Promise<T> {
  return apiRequest<T>(path, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

export function deleteJson<T = void>(path: string): Promise<T> {
  return apiRequest<T>(path, { method: "DELETE" });
}

/** Upload multipart form data (e.g. a `.docx` resume). */
export function uploadForm<T>(path: string, form: FormData): Promise<T> {
  return apiRequest<T>(path, { method: "POST", body: form });
}

export function newIdempotencyKey(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `idem-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

/** Session actions talk to the dedicated auth BFF routes. */
export async function login(password: string): Promise<void> {
  const response = await fetch("/api/auth/login", {
    method: "POST",
    credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ password }),
  });
  if (!response.ok) throw await toError(response);
}

export async function logout(): Promise<void> {
  const response = await fetch("/api/auth/logout", {
    method: "POST",
    credentials: "same-origin",
  });
  if (!response.ok && response.status !== 204) throw await toError(response);
}
