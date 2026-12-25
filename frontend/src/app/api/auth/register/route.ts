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

  const clientIp = request.headers.get("x-forwarded-for");
  const registered = await callBackend("user", "/users/register", { method: "POST", body, clientIp });
  if (registered.status !== 201) {
    return NextResponse.json(registered.body, { status: registered.status });
  }

  // The account exists from here on, so a failed login is not a failed registration.
  const { email, password } = JSON.parse(body) as { email: string; password: string };
  const login = await callBackend("user", "/users/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
    clientIp,
  });

  const token = login.status === 200 ? tokenFrom(login.body) : null;
  const response = NextResponse.json(
    { status: "Success", message: "Created", data: { signed_in: true } },
    { status: 201 },
  );
  if (!token || !startSession(request, response, token)) {
    return NextResponse.json(
      { status: "Success", message: "Created", data: { signed_in: false } },
      { status: 201 },
    );
  }

  return response;
}
