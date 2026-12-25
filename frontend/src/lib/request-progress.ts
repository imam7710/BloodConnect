import type { BloodRequest, DonorMatch, DonorProfile, MatchStatus } from "./api/types";

export type DonorRow = {
  match: DonorMatch;
  /** False when a matched donor no longer fits, for example after switching availability off. */
  available: boolean;
  canInvite: boolean;
};

export type RequestProgress = {
  rows: DonorRow[];
  acceptedCount: number;
  /** Enough donors accepted. The backend turns down any further acceptance. */
  isFilled: boolean;
};

const ORDER: Record<MatchStatus, number> = { accepted: 0, invited: 1, matched: 2, declined: 3 };

/**
 * Joins the matches stored on a request with the profiles of donors who fit it now.
 * `donors` is undefined while they are loading or when they could not be loaded.
 */
export function requestProgress(request: BloodRequest, donors: DonorProfile[] | undefined): RequestProgress {
  const matches = request.donor_matches ?? [];
  const profiles = new Map(donors?.map((donor) => [donor.id, donor]));
  const acceptedCount = matches.filter((match) => match.status === "accepted").length;
  const isFilled = acceptedCount >= request.quantity;

  const rows = matches
    // The backend also matches requesters with their own donor profile.
    .filter((match) => profiles.get(match.donor_id)?.user_id !== request.requester_id)
    .map((match) => {
      const available = profiles.has(match.donor_id);

      return {
        match,
        available,
        canInvite: available && match.status === "matched" && request.status === "pending" && !isFilled,
      };
    })
    .sort((a, b) => ORDER[a.match.status] - ORDER[b.match.status] || a.match.id.localeCompare(b.match.id));

  return { rows, acceptedCount, isFilled };
}
