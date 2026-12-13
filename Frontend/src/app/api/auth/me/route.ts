import { proxyRequest } from "@/lib/api/proxy";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  return proxyRequest(request, "/auth/me");
}
