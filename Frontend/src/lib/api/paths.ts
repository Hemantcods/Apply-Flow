/**
 * Shared, framework-agnostic API path helpers.
 *
 * Deliberately directive-free so both server components and client
 * components can import it: functions exported from `"use client"` modules
 * cannot be called during server rendering.
 */

const BACKEND_PROXY = "/api/backend";

/** Same-origin URL suitable for `<a download>` / `window.location`. */
export function downloadUrl(path: string): string {
  const suffix = path.startsWith("/") ? path : `/${path}`;
  return `${BACKEND_PROXY}${suffix}`;
}
