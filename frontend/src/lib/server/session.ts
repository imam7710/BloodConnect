export const SESSION_COOKIE = "bc_session";

export type Session = {
  email: string;
  expiresAt: number;
};

/**
 * Reads the token's claims without checking its signature. Use the result only
 * for redirects and display: the Go services verify the token on every request.
 */
export function readSession(token: string | undefined, now = Date.now()): Session | null {
  const payload = token?.split(".")[1];
  if (!payload) {
    return null;
  }

  try {
    const claims: unknown = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (typeof claims !== "object" || claims === null) {
      return null;
    }

    const { email, exp } = claims as { email?: unknown; exp?: unknown };
    if (typeof email !== "string" || typeof exp !== "number" || exp * 1000 <= now) {
      return null;
    }

    return { email, expiresAt: exp * 1000 };
  } catch {
    return null;
  }
}

/** Accepts only paths within this site, so a link cannot send users elsewhere after login. */
export function safeNextPath(value: unknown, fallback = "/dashboard"): string {
  if (typeof value !== "string" || !value.startsWith("/")) {
    return fallback;
  }

  try {
    const base = "http://internal.invalid";
    const url = new URL(value, base);
    if (url.origin !== base || url.pathname.startsWith("//") || url.pathname.startsWith("/api/")) {
      return fallback;
    }

    return url.pathname + url.search;
  } catch {
    return fallback;
  }
}

/** Browsers send Origin on every cross-site request that changes data. */
export function isSameOrigin(headers: Headers): boolean {
  const origin = headers.get("origin");
  if (origin === null) {
    const site = headers.get("sec-fetch-site");
    return site === null || site === "same-origin" || site === "none";
  }

  const host = headers.get("x-forwarded-host")?.split(",")[0]?.trim() || headers.get("host");

  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}
