import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "./client";
import { queryKeys } from "./query-keys";
import type { Donation } from "./types";

const POLL_MS = 30_000;

/** Donations for blood requests made by the signed-in user, not donations they gave. */
export function useDonations() {
  return useQuery({
    queryKey: queryKeys.donations,
    queryFn: async ({ signal }) => (await apiRequest<Donation[] | null>("/donations", { signal })) ?? [],
    refetchInterval: POLL_MS,
  });
}

export function useCompleteDonation(id: string) {
  const client = useQueryClient();

  return useMutation({
    mutationFn: () => apiRequest<Donation>(`/donations/${id}/complete`, { method: "PATCH" }),
    // The last donation a request needs also completes the request.
    onSettled: () =>
      Promise.all([
        client.invalidateQueries({ queryKey: queryKeys.donations }),
        client.invalidateQueries({ queryKey: queryKeys.bloodRequests }),
      ]),
  });
}
