import { ApiError, toApiError } from "./errors";

type Options = {
  method?: "GET" | "POST" | "PUT" | "PATCH";
  body?: unknown;
  signal?: AbortSignal;
};

async function send(url: string, { method = "GET", body, signal }: Options): Promise<unknown> {
  let response: Response;
  try {
    response = await fetch(url, {
      method,
      signal,
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch (error) {
    if (signal?.aborted) {
      throw error;
    }
    throw new ApiError(0, "NETWORK_ERROR", "network request failed");
  }

  const payload: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    throw toApiError(response.status, payload);
  }

  return (payload as { data?: unknown } | null)?.data;
}

/** Calls /api/auth/*. A 401 here means wrong credentials, so it is left to the form. */
export async function authRequest<T>(path: "login" | "register" | "logout", body?: unknown): Promise<T> {
  return (await send(`/api/auth/${path}`, { method: "POST", body })) as T;
}

/** Calls a Go service through the BFF and returns the `data` field of its answer. */
export async function apiRequest<T>(path: string, options: Options = {}): Promise<T> {
  try {
    return (await send(`/api/proxy${path}`, options)) as T;
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      const next = window.location.pathname + window.location.search;
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign(`/login?next=${encodeURIComponent(next)}`);
    }
    throw error;
  }
}
