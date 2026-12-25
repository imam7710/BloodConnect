import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "./client";
import { queryKeys } from "./query-keys";
import type { DonorMatch } from "./types";

const POLL_MS = 30_000;

/** Matches of the signed-in user as a donor. */
export function useInvitations() {
  return useQuery({
    queryKey: queryKeys.invitations,
    queryFn: async ({ signal }) => (await apiRequest<DonorMatch[] | null>("/donor-matches", { signal })) ?? [],
    refetchInterval: POLL_MS,
  });
}
