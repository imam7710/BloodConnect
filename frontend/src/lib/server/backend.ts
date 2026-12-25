import "server-only";

import { NextResponse, type NextRequest } from "next/server";
import { serviceUrl, type Service } from "./env";
import { SESSION_COOKIE, readSession } from "./session";

// donor_service may spend up to 20 seconds on its own upstream calls.
const TIMEOUT_MS = 25_000;
const MAX_BODY_CHARS = 64 * 1024;

type BackendRequest = {
  method: string;
  token?: string;
  body?: string;
  clientIp?: string | null;
};

export type BackendResult = {
  status: number;
  body: unknown;
};

function failure(status: number, code: string, message: string): BackendResult {
  return { status, body: { error: { code, message, details: null } } };
}

export function errorResponse(status: number, code: string, message: string): NextResponse {
  return NextResponse.json(failure(status, code, message).body, { status });
}

/** Calls a Go service. Connection problems come back in the standard error format. */
export async function callBackend(
  service: Service,
  path: string,
  { method, token, body, clientIp }: BackendRequest,
): Promise<BackendResult> {
  const headers = new Headers({ Accept: "application/json" });
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }
  if (body) {
    headers.set("Content-Type", "application/json");
  }
  if (clientIp) {
    // user_service counts login attempts per client, not per frontend server.
    headers.set("X-Forwarded-For", clientIp);
  }

  try {
    const response = await fetch(`${serviceUrl(service)}/api/v1${path}`, {
      method,
      headers,
      body: body || undefined,
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });

    return { status: response.status, body: await response.json() };
  } catch (error) {
    if (error instanceof DOMException && error.name === "TimeoutError") {
      return failure(504, "GATEWAY_TIMEOUT", "the service took too long to respond");
    }

    console.error(`${service}_service request failed: ${method} ${path}`, error);
    return failure(502, "BAD_GATEWAY", "the service is unreachable");
  }
}

/** Returns null when the body is larger than any form in this app could send. */
export async function readBody(request: NextRequest): Promise<string | null> {
  if (Number(request.headers.get("content-length") ?? 0) > MAX_BODY_CHARS) {
    return null;
  }

  const body = await request.text();
  return body.length > MAX_BODY_CHARS ? null : body;
}

/** Returns false when the token is not usable, so no session was started. */
export function startSession(request: NextRequest, response: NextResponse, token: string): boolean {
  const session = readSession(token);
  if (!session) {
    return false;
  }

  response.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: isHttps(request),
    path: "/",
    expires: new Date(session.expiresAt),
  });
  return true;
}

export function endSession(response: NextResponse): void {
  response.cookies.set(SESSION_COOKIE, "", { httpOnly: true, sameSite: "lax", path: "/", maxAge: 0 });
}

function isHttps(request: NextRequest): boolean {
  const proto = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
  return (proto ?? request.nextUrl.protocol.replace(":", "")) === "https";
}

export function tokenFrom(body: unknown): string | null {
  const token = (body as { data?: { token?: unknown } } | null)?.data?.token;
  return typeof token === "string" ? token : null;
}
