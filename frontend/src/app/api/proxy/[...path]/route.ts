import { NextResponse, type NextRequest } from "next/server";
import { resolveRoute } from "@/lib/server/allowed-routes";
import { callBackend, endSession, errorResponse, readBody } from "@/lib/server/backend";
import { SESSION_COOKIE, isSameOrigin } from "@/lib/server/session";

type Context = { params: Promise<{ path: string[] }> };

async function handle(request: NextRequest, { params }: Context) {
  if (request.method !== "GET" && !isSameOrigin(request.headers)) {
    return errorResponse(403, "FORBIDDEN", "cross-site request rejected");
  }

  const { path } = await params;
  const target = resolveRoute(request.method, path, request.nextUrl.searchParams);
  if (!target) {
    return errorResponse(404, "NOT_FOUND", "unknown endpoint");
  }

  const token = request.cookies.get(SESSION_COOKIE)?.value;
  if (!token) {
    return errorResponse(401, "UNAUTHORIZED", "not signed in");
  }

  const body = request.method === "GET" ? "" : await readBody(request);
  if (body === null) {
    return errorResponse(413, "REQUEST_ENTITY_TOO_LARGE", "request body is too large");
  }

  const result = await callBackend(target.service, target.path, { method: request.method, token, body });
  const response = NextResponse.json(result.body, {
    status: result.status,
    headers: { "Cache-Control": "no-store" },
  });
  if (result.status === 401) {
    endSession(response);
  }

  return response;
}

export { handle as GET, handle as POST, handle as PUT, handle as PATCH };
