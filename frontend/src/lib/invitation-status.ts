import type { BloodRequest, DonorMatch } from "./api/types";

/** What an invitation means to the donor. `closed`: the request ended before they answered. */
export type InvitationStatus = "open" | "accepted" | "declined" | "closed";

export type Invitation = {
  id: string;
  match: DonorMatch;
  request: BloodRequest;
  status: InvitationStatus;
  /** A route only helps while the donor may still travel to the hospital. */
  showRoute: boolean;
};

const ORDER: Record<InvitationStatus, number> = { open: 0, accepted: 1, closed: 2, declined: 2 };

/** Open invitations first, the most urgent on top. Answered and closed ones follow, newest first. */
export function toInvitations(matches: DonorMatch[]): Invitation[] {
  return matches
    .flatMap((match): Invitation[] => {
      const request = match.blood_request;
      if (!request || match.status === "matched") {
        return [];
      }

      const isPending = request.status === "pending";
      const status = match.status === "invited" ? (isPending ? "open" : "closed") : match.status;
      const showRoute = isPending && status !== "declined";

      return [{ id: match.id, match, request, status, showRoute }];
    })
    .sort(
      (a, b) =>
        ORDER[a.status] - ORDER[b.status] ||
        (a.status === "open"
          ? a.request.needed_at.localeCompare(b.request.needed_at)
          : b.match.updated_at.localeCompare(a.match.updated_at)),
    );
}
