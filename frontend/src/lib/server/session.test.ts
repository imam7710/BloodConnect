import { describe, expect, it } from "vitest";
import { isSameOrigin, readSession, safeNextPath } from "./session";

const NOW = Date.UTC(2026, 0, 1);

function token(claims: unknown): string {
  return `header.${Buffer.from(JSON.stringify(claims)).toString("base64url")}.signature`;
}

describe("readSession", () => {
  it("reads email and expiry", () => {
    const exp = NOW / 1000 + 60;
    expect(readSession(token({ email: "a@b.id", exp }), NOW)).toEqual({ email: "a@b.id", expiresAt: exp * 1000 });
  });

  it("rejects expired and malformed tokens", () => {
    expect(readSession(token({ email: "a@b.id", exp: NOW / 1000 }), NOW)).toBeNull();
    expect(readSession(token({ exp: NOW / 1000 + 60 }), NOW)).toBeNull();
    expect(readSession(token(null), NOW)).toBeNull();
    expect(readSession("a.%%%.c", NOW)).toBeNull();
    expect(readSession("", NOW)).toBeNull();
    expect(readSession(undefined, NOW)).toBeNull();
  });
});

describe("safeNextPath", () => {
  it("keeps paths within the site", () => {
    expect(safeNextPath("/requests/new?a=1")).toBe("/requests/new?a=1");
  });

  it.each(["https://evil.example", "//evil.example", "/\\evil.example", "/.//evil.example", "/\t/evil.example", "javascript:alert(1)", "/api/auth/logout", ["/a"], undefined])(
    "falls back for %s",
    (value) => {
      expect(safeNextPath(value)).toBe("/dashboard");
    },
  );
});

describe("isSameOrigin", () => {
  it("compares Origin with the host the browser used", () => {
    expect(isSameOrigin(new Headers({ origin: "http://localhost:3000", host: "localhost:3000" }))).toBe(true);
    expect(
      isSameOrigin(new Headers({ origin: "https://app.id", host: "frontend:3000", "x-forwarded-host": "app.id" })),
    ).toBe(true);
    expect(isSameOrigin(new Headers({ origin: "https://evil.example", host: "app.id" }))).toBe(false);
    expect(isSameOrigin(new Headers({ origin: "null", host: "app.id" }))).toBe(false);
  });

  it("uses Sec-Fetch-Site when Origin is missing", () => {
    expect(isSameOrigin(new Headers({ host: "app.id", "sec-fetch-site": "cross-site" }))).toBe(false);
    expect(isSameOrigin(new Headers({ host: "app.id" }))).toBe(true);
  });
});
