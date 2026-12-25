import { NextResponse, type NextRequest } from "next/server";
import { callBackend, errorResponse, readBody, startSession, tokenFrom } from "@/lib/server/backend";
import { isSameOrigin } from "@/lib/server/session";

export async function POST(request: NextRequest) {
  if (!isSameOrigin(request.headers)) {
    return errorResponse(403, "FORBIDDEN", "cross-site request rejected");
  }

  const body = await readBody(request);
  if (body === null) {
    return errorResponse(413, "REQUEST_ENTITY_TOO_LARGE", "request body is too large");
  }

  const result = await callBackend("user", "/users/login", {
    method: "POST",
    body,
    clientIp: request.headers.get("x-forwarded-for"),
  });
  if (result.status !== 200) {
    return NextResponse.json(result.body, { status: result.status });
  }

  const token = tokenFrom(result.body);
  const response = NextResponse.json({ status: "Success", message: "Login Success" });
  if (!token || !startSession(request, response, token)) {
    return errorResponse(502, "BAD_GATEWAY", "user_service returned an unusable token");
  }

  return response;
}
