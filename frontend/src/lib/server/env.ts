import "server-only";

export type Service = "user" | "donor";

export function serviceUrl(service: Service): string {
  const url =
    service === "user"
      ? process.env.USER_SERVICE_URL || "http://localhost:1323"
      : process.env.DONOR_SERVICE_URL || "http://localhost:1324";

  return url.replace(/\/+$/, "");
}

/** Read when a page is served, so changing the map provider needs no new build. */
export function mapTiles() {
  return {
    url: process.env.MAP_TILE_URL || "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
    attribution:
      process.env.MAP_TILE_ATTRIBUTION ||
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  };
}
