import { describe, expect, it } from "vitest";
import { resolveRoute } from "./allowed-routes";

const ID = "3f2a9c1e-5b7d-4e8a-9c21-7d4e5f6a8b90";
const none = new URLSearchParams();

describe("resolveRoute", () => {
  it("sends each path to its service", () => {
    expect(resolveRoute("GET", ["users", "donor-profile"], none)).toEqual({
      service: "user",
      path: "/users/donor-profile",
    });
    expect(resolveRoute("POST", ["blood-requests", ID, "invite", ID], none)).toEqual({
      service: "donor",
      path: `/blood-requests/${ID}/invite/${ID}`,
    });
  });

  it("keeps the trailing slash that donor_service expects", () => {
    expect(resolveRoute("GET", ["donor-matches"], none)?.path).toBe("/donor-matches/");
  });

  it("forwards only known query parameters", () => {
    const search = new URLSearchParams({ city: "Bandung & sekitar", apiKey: "x" });
    expect(resolveRoute("GET", ["hospitals"], search)?.path).toBe("/hospitals?city=Bandung+%26+sekitar");
  });

  it("rejects service-to-service endpoints", () => {
    expect(resolveRoute("GET", ["users", "donor-profile", "search"], none)).toBeNull();
    expect(resolveRoute("GET", ["users", "donor-profile", ID], none)).toBeNull();
  });

  it("rejects unknown methods, IDs and paths", () => {
    expect(resolveRoute("PATCH", ["blood-requests"], none)).toBeNull();
    expect(resolveRoute("GET", ["blood-requests", "../users"], none)).toBeNull();
    expect(resolveRoute("POST", ["users", "login"], none)).toBeNull();
  });
});
