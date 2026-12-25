import { describe, expect, it } from "vitest";
import type { BloodRequest, DonorMatch, DonorProfile, MatchStatus } from "./api/types";
import { requestProgress } from "./request-progress";

const match = (donor: string, status: MatchStatus) => ({ id: `m-${donor}`, donor_id: donor, status }) as DonorMatch;
const donor = (id: string, user = `user-${id}`) => ({ id, user_id: user }) as DonorProfile;
const request = (matches: DonorMatch[], extra: Partial<BloodRequest> = {}) =>
  ({ requester_id: "me", quantity: 2, status: "pending", donor_matches: matches, ...extra }) as BloodRequest;

describe("requestProgress", () => {
  it("allows inviting only matched donors who are still available", () => {
    const { rows } = requestProgress(
      request([match("a", "matched"), match("b", "matched"), match("c", "invited"), match("d", "declined")]),
      [donor("a"), donor("c"), donor("d")],
    );

    expect(rows.map((row) => [row.match.donor_id, row.available, row.canInvite])).toEqual([
      ["c", true, false],
      ["a", true, true],
      ["b", false, false],
      ["d", true, false],
    ]);
  });

  it("stops inviting once enough donors accepted", () => {
    const progress = requestProgress(
      request([match("a", "accepted"), match("b", "matched")], { quantity: 1 }),
      [donor("a"), donor("b")],
    );

    expect(progress).toMatchObject({ acceptedCount: 1, isFilled: true });
    expect(progress.rows.some((row) => row.canInvite)).toBe(false);
  });

  it("does not allow inviting for a closed request", () => {
    const { rows } = requestProgress(request([match("a", "matched")], { status: "cancelled" }), [donor("a")]);
    expect(rows[0]?.canInvite).toBe(false);
  });

  it("hides the requester's own donor profile", () => {
    expect(requestProgress(request([match("a", "matched")]), [donor("a", "me")]).rows).toEqual([]);
  });

  it("handles a request without matches", () => {
    expect(requestProgress(request([], { donor_matches: undefined }), undefined)).toEqual({
      rows: [],
      acceptedCount: 0,
      isFilled: false,
    });
  });
});
