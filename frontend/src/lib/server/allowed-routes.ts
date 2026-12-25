import type { Service } from "./env";

type Route = {
  method: "GET" | "POST" | "PUT" | "PATCH";
  service: Service;
  path: string;
  query?: string[];
};

/**
 * Every backend endpoint the browser may reach. Login and registration go
 * through /api/auth, and service-to-service endpoints are left out on purpose.
 */
const ROUTES: Route[] = [
  { method: "GET", service: "user", path: "/users/donor-profile" },
  { method: "PUT", service: "user", path: "/users/donor-profile" },

  { method: "GET", service: "donor", path: "/blood-requests" },
  { method: "POST", service: "donor", path: "/blood-requests" },
  { method: "GET", service: "donor", path: "/blood-requests/:id" },
  { method: "PUT", service: "donor", path: "/blood-requests/:id/cancel" },
  { method: "GET", service: "donor", path: "/blood-requests/:id/matches" },
  { method: "POST", service: "donor", path: "/blood-requests/:id/invite/:id" },

  // The trailing slash is part of this route in donor_service.
  { method: "GET", service: "donor", path: "/donor-matches/" },
  { method: "PATCH", service: "donor", path: "/donor-matches/:id/accept" },
  { method: "PATCH", service: "donor", path: "/donor-matches/:id/decline" },
  { method: "GET", service: "donor", path: "/donor-matches/:id/route" },

  { method: "GET", service: "donor", path: "/donations" },
  { method: "POST", service: "donor", path: "/donations" },
  { method: "PATCH", service: "donor", path: "/donations/:id/complete" },

  { method: "GET", service: "donor", path: "/hospitals", query: ["city"] },
];

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export type BackendTarget = {
  service: Service;
  path: string;
};

export function resolveRoute(
  method: string,
  segments: string[],
  search: URLSearchParams,
): BackendTarget | null {
  for (const route of ROUTES) {
    const parts = route.path.split("/").filter(Boolean);
    const matches =
      route.method === method &&
      parts.length === segments.length &&
      parts.every((part, i) => (part === ":id" ? UUID.test(segments[i] ?? "") : part === segments[i]));

    if (!matches) {
      continue;
    }

    const query = new URLSearchParams();
    for (const key of route.query ?? []) {
      const value = search.get(key);
      if (value !== null) {
        query.set(key, value);
      }
    }

    const path = `/${segments.join("/")}${route.path.endsWith("/") ? "/" : ""}`;
    return { service: route.service, path: query.size > 0 ? `${path}?${query}` : path };
  }

  return null;
}
