import type { DonorRoute } from "./api/types";

export type LatLng = [latitude: number, longitude: number];

/** Turns the GeoJSON line into the latitude-first points that Leaflet uses. */
export function routeLines(route: DonorRoute): LatLng[][] {
  return (route.geometry?.coordinates ?? [])
    .map((line) =>
      line.flatMap(([longitude, latitude]): LatLng[] =>
        longitude === undefined || latitude === undefined ? [] : [[latitude, longitude]],
      ),
    )
    .filter((line) => line.length > 1);
}

export function routeKilometres(route: DonorRoute): number {
  return route.distance_units.toLowerCase() === "meters" ? route.distance / 1000 : route.distance;
}
