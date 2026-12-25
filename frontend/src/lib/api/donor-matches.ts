import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "./client";
import { queryKeys } from "./query-keys";
import type { DonorMatch, DonorRoute } from "./types";

const POLL_MS = 30_000;
const ROUTE_STALE_MS = 5 * 60_000;

/** Matches of the signed-in user as a donor. */
export function useInvitations() {
  return useQuery({
    queryKey: queryKeys.invitations,
    queryFn: async ({ signal }) => (await apiRequest<DonorMatch[] | null>("/donor-matches", { signal })) ?? [],
    refetchInterval: POLL_MS,
  });
}

export function useRespondToInvitation(matchId: string) {
  const client = useQueryClient();

  return useMutation({
    mutationFn: (answer: "accept" | "decline") =>
      apiRequest<DonorMatch>(`/donor-matches/${matchId}/${answer}`, { method: "PATCH" }),
    // Also after an error, because the request may have been closed in the meantime.
    onSettled: () => client.invalidateQueries({ queryKey: queryKeys.invitations }),
  });
}

/** Every call uses paid Geoapify credit, and donor_service already retries by itself. */
export function useDonorRoute(matchId: string) {
  return useQuery({
    queryKey: queryKeys.donorRoute(matchId),
    queryFn: ({ signal }) => apiRequest<DonorRoute>(`/donor-matches/${matchId}/route`, { signal }),
    staleTime: ROUTE_STALE_MS,
    refetchOnWindowFocus: false,
    retry: false,
  });
}
