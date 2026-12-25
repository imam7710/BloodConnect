import { describe, expect, it } from "vitest";
import type { DonorRoute } from "./api/types";
import { formatDuration } from "./format";
import { routeKilometres, routeLines } from "./route";

const route = (extra: Partial<DonorRoute>): DonorRoute => ({
  distance: 5230,
  distance_units: "meters",
  time: 840,
  mode: "Drive",
  ...extra,
});

describe("routeLines", () => {
  it("puts latitude first", () => {
    const coordinates = [
      [
        [106.9896, -6.2349],
        [106.9921, -6.238],
      ],
    ];
    expect(routeLines(route({ geometry: { type: "MultiLineString", coordinates } }))).toEqual([
      [
        [-6.2349, 106.9896],
        [-6.238, 106.9921],
      ],
    ]);
  });

  it("returns no lines when there is nothing to draw", () => {
    expect(routeLines(route({}))).toEqual([]);
    expect(routeLines(route({ geometry: { type: "", coordinates: null } }))).toEqual([]);
    expect(routeLines(route({ geometry: { type: "MultiLineString", coordinates: [[[106.9, -6.2]]] } }))).toEqual([]);
  });
});

describe("routeKilometres", () => {
  it("converts metres, however the unit is capitalised", () => {
    expect(routeKilometres(route({}))).toBe(5.23);
    expect(routeKilometres(route({ distance_units: "Meters" }))).toBe(5.23);
  });
});

describe("formatDuration", () => {
  it("shows hours only when needed", () => {
    expect([20, 840, 3600, 3900].map(formatDuration)).toEqual(["1 menit", "14 menit", "1 jam", "1 jam 5 menit"]);
  });
});
