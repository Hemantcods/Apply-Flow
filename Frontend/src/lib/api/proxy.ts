/**
 * Shared upstream relay for the Next.js BFF route handlers.
 *
 * Copies the incoming request to the Express backend, then mirrors the status,
 * content headers and every `Set-Cookie` back to the browser so login/logout
 * and file downloads behave exactly as if the browser spoke to the backend.
 */

export const BACKEND_URL = (
  process.env.BACKEND_URL || "http://localhost:4000"
).replace(/\/+$/, "");

const API_PREFIX = "/api/v1";

const FORWARDED_REQUEST_HEADERS = [
  "cookie",
  "content-type",
  "idempotency-key",
  "accept",
] as const;

const RELAYED_RESPONSE_HEADERS = [
  "content-type",
  "content-disposition",
  "cache-control",
  "etag",
  "last-modified",
] as const;

function upstreamUrl(path: string, search = ""): string {
  const suffix = path.startsWith("/") ? path : `/${path}`;
  return `${BACKEND_URL}${API_PREFIX}${suffix}${search}`;
}

function setCookies(headers: Headers): string[] {
  const withGetter = headers as Headers & { getSetCookie?: () => string[] };
  if (typeof withGetter.getSetCookie === "function") {
    return withGetter.getSetCookie();
  }
  const single = headers.get("set-cookie");
  return single ? [single] : [];
}

export async function proxyRequest(
  request: Request,
  path: string,
): Promise<Response> {
  const method = request.method.toUpperCase();
  const headers = new Headers();

  for (const name of FORWARDED_REQUEST_HEADERS) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }
  if (!headers.has("accept")) headers.set("accept", "application/json");

  if (process.env.BACKEND_API_TOKEN) {
    headers.set("Authorization", `Bearer ${process.env.BACKEND_API_TOKEN}`);
  }

  const body =
    method === "GET" || method === "HEAD"
      ? undefined
      : await request.arrayBuffer();

  const search = new URL(request.url).search;

  let upstream: Response;
  try {
    upstream = await fetch(upstreamUrl(path, search), {
      method,
      headers,
      body,
      cache: "no-store",
      redirect: "manual",
    });
  } catch (cause) {
    return Response.json(
      {
        success: false,
        error: {
          code: "BACKEND_UNREACHABLE",
          message: `Could not reach the ApplyFlow backend at ${BACKEND_URL}`,
        },
      },
      { status: 502 },
    );
  }

  const responseHeaders = new Headers();
  for (const name of RELAYED_RESPONSE_HEADERS) {
    const value = upstream.headers.get(name);
    if (value) responseHeaders.set(name, value);
  }
  for (const cookie of setCookies(upstream.headers)) {
    responseHeaders.append("set-cookie", cookie);
  }

  if (upstream.status === 204) {
    return new Response(null, { status: 204, headers: responseHeaders });
  }

  return new Response(upstream.body, {
    status: upstream.status,
    statusText: upstream.statusText,
    headers: responseHeaders,
  });
}
