import { describe, expect, it } from "vitest";
import type { BloodRequest, Donation, DonationStatus } from "./api/types";
import { donationRows } from "./donation-rows";

const donation = (id: string, request: string, status: DonationStatus, created = "2026-01-01") =>
  ({ id, blood_request_id: request, status, created_at: created }) as Donation;
const requests = [
  { id: "active", status: "pending" },
  { id: "cancelled", status: "cancelled" },
] as BloodRequest[];

describe("donationRows", () => {
  it("marks a pending donation of a cancelled request, but keeps a completed one", () => {
    const rows = donationRows(
      [donation("a", "active", "pending"), donation("b", "cancelled", "pending"), donation("c", "cancelled", "completed")],
      requests,
    );
    expect(rows.map((row) => [row.donation.id, row.status])).toEqual([
      ["a", "pending"],
      ["b", "cancelled"],
      ["c", "completed"],
    ]);
  });

  it("puts pending donations first, then the newest", () => {
    const rows = donationRows(
      [
        donation("old", "active", "completed", "2026-01-01"),
        donation("new", "active", "completed", "2026-01-03"),
        donation("pending", "active", "pending", "2026-01-02"),
      ],
      requests,
    );
    expect(rows.map((row) => row.donation.id)).toEqual(["pending", "new", "old"]);
  });

  it("keeps a donation whose request is unknown", () => {
    expect(donationRows([donation("a", "gone", "pending")], requests)).toMatchObject([
      { request: undefined, status: "pending" },
    ]);
  });
});
