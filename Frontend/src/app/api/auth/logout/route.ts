import { proxyRequest } from "@/lib/api/proxy";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  return proxyRequest(request, "/auth/logout");
}
