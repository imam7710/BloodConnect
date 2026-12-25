import { describe, expect, it } from "vitest";
import type { BloodRequest, DonorMatch, MatchStatus, RequestStatus } from "./api/types";
import { toInvitations } from "./invitation-status";

const match = (id: string, status: MatchStatus, request: RequestStatus, date = "2026-01-01") =>
  ({
    id,
    status,
    updated_at: date,
    blood_request: { status: request, needed_at: date } as BloodRequest,
  }) as DonorMatch;

describe("toInvitations", () => {
  it("closes an unanswered invitation when its request ends", () => {
    const result = toInvitations([
      match("a", "invited", "pending"),
      match("b", "invited", "cancelled"),
      match("c", "invited", "completed"),
    ]);
    expect(result.map(({ id, status, showRoute }) => [id, status, showRoute])).toEqual([
      ["a", "open", true],
      ["b", "closed", false],
      ["c", "closed", false],
    ]);
  });

  it("shows the route of an accepted invitation only while the request is active", () => {
    const [active, done] = toInvitations([
      match("a", "accepted", "pending", "2026-01-02"),
      match("b", "accepted", "completed", "2026-01-01"),
    ]);
    expect([active?.showRoute, done?.showRoute]).toEqual([true, false]);
  });

  it("puts open invitations first, by the date the blood is needed", () => {
    const result = toInvitations([
      match("declined", "declined", "pending", "2026-01-05"),
      match("accepted", "accepted", "pending", "2026-01-01"),
      match("later", "invited", "pending", "2026-01-04"),
      match("sooner", "invited", "pending", "2026-01-03"),
    ]);
    expect(result.map(({ id }) => id)).toEqual(["sooner", "later", "accepted", "declined"]);
  });

  it("skips matches that were not invited or came without a request", () => {
    expect(
      toInvitations([match("a", "matched", "pending"), { id: "b", status: "invited" } as DonorMatch]),
    ).toEqual([]);
  });
});
