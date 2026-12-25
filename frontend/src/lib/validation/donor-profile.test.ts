import { describe, expect, it } from "vitest";
import { citySchema, donorProfileSchema } from "./donor-profile";

describe("citySchema", () => {
  it.each([
    ["Bandung", "Bandung"],
    ["  kota   bandung ", "Bandung"],
    ["tanjung pinang", "Tanjung Pinang"],
    ["DKI Jakarta", "DKI Jakarta"],
  ])("saves %s as %s", (input, expected) => {
    expect(citySchema.parse(input)).toBe(expected);
  });

  // The backend searches with ILIKE, where % and _ are wildcards.
  it.each(["", "  ", "%", "Band_ng", "Bandung 1"])("rejects '%s'", (input) => {
    expect(citySchema.safeParse(input).success).toBe(false);
  });
});

describe("donorProfileSchema", () => {
  it("treats 0, 0 as a missing location", () => {
    const profile = { blood_type: "O-", city: "Bandung", latitude: 0, longitude: 0 };
    expect(donorProfileSchema.safeParse(profile).success).toBe(false);
    expect(donorProfileSchema.safeParse({ ...profile, latitude: -6.9, longitude: 107.6 }).success).toBe(true);
  });
});
