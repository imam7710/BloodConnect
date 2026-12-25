import type { BloodRequest, Donation, DonationStatus } from "./api/types";

export type DonationRow = {
  donation: Donation;
  /** Undefined only when the request is missing from the user's list. */
  request: BloodRequest | undefined;
  /** `cancelled`: the request was cancelled, so the backend refuses to complete the donation. */
  status: DonationStatus | "cancelled";
};

/** Adds the blood request to each donation, which the API sends as an ID. Pending ones come first. */
export function donationRows(donations: Donation[], requests: BloodRequest[]): DonationRow[] {
  const byId = new Map(requests.map((request) => [request.id, request]));

  return donations
    .map((donation): DonationRow => {
      const request = byId.get(donation.blood_request_id);
      const isCancelled = donation.status === "pending" && request?.status === "cancelled";

      return { donation, request, status: isCancelled ? "cancelled" : donation.status };
    })
    .sort(
      (a, b) =>
        Number(b.status === "pending") - Number(a.status === "pending") ||
        b.donation.created_at.localeCompare(a.donation.created_at),
    );
}
