import { describe, expect, it } from "vitest";
import { errorMessage, toApiError } from "./errors";

describe("toApiError", () => {
  it("reads the standard error format", () => {
    const error = toApiError(409, { error: { code: "CONFLICT", message: "email already registered", details: null } });
    expect(error).toMatchObject({ status: 409, code: "CONFLICT", message: "email already registered" });
  });

  it("copes with a body that is not JSON", () => {
    expect(toApiError(500, null)).toMatchObject({ status: 500, code: "UNKNOWN" });
  });
});

describe("errorMessage", () => {
  it("prefers the message of the page", () => {
    const error = toApiError(401, null);
    expect(errorMessage(error, { 401: "Email atau kata sandi salah." })).toBe("Email atau kata sandi salah.");
    expect(errorMessage(error)).toContain("Sesi");
  });

  it("has a fallback for anything else", () => {
    expect(errorMessage(new Error("boom"))).toBe("Terjadi kesalahan di server. Coba lagi.");
  });
});
