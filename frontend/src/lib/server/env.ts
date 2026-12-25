import "server-only";

export type Service = "user" | "donor";

export function serviceUrl(service: Service): string {
  const url =
    service === "user"
      ? process.env.USER_SERVICE_URL || "http://localhost:1323"
      : process.env.DONOR_SERVICE_URL || "http://localhost:1324";

  return url.replace(/\/+$/, "");
}
