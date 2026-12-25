import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "./client";
import { queryKeys } from "./query-keys";
import type { BloodRequest, DonorMatch, DonorProfile, Urgency } from "./types";

const DETAIL_POLL_MS = 15_000;
// Each call makes donor_service search for donors again, so it runs less often.
const MATCHES_POLL_MS = 60_000;

export type NewBloodRequest = Pick<
  BloodRequest,
  "blood_type" | "quantity" | "hospital_external_id" | "hospital_name" | "city" | "latitude" | "longitude" | "notes" | "needed_at"
> & { urgency: Urgency };

export function useBloodRequests() {
  return useQuery({
    queryKey: queryKeys.bloodRequests,
    queryFn: async ({ signal }) => {
      const requests = (await apiRequest<BloodRequest[] | null>("/blood-requests", { signal })) ?? [];
      return requests.sort((a, b) => b.created_at.localeCompare(a.created_at));
    },
  });
}

export function useBloodRequest(id: string) {
  return useQuery({
    queryKey: queryKeys.bloodRequest(id),
    queryFn: ({ signal }) => apiRequest<BloodRequest>(`/blood-requests/${id}`, { signal }),
    refetchInterval: ({ state }) => (state.data?.status === "pending" ? DETAIL_POLL_MS : false),
  });
}

/** Profiles of donors who fit the request right now. The call also records new matches. */
export function useMatchedDonors(id: string, enabled: boolean) {
  const client = useQueryClient();

  return useQuery({
    queryKey: queryKeys.matchedDonors(id),
    enabled,
    refetchInterval: MATCHES_POLL_MS,
    queryFn: async ({ signal }) => {
      const donors = await apiRequest<DonorProfile[] | null>(`/blood-requests/${id}/matches`, { signal });
      await client.invalidateQueries({ queryKey: queryKeys.bloodRequest(id) });
      return donors ?? [];
    },
  });
}

export function useCreateBloodRequest() {
  const client = useQueryClient();

  return useMutation({
    mutationFn: (request: NewBloodRequest) =>
      apiRequest<BloodRequest>("/blood-requests", { method: "POST", body: request }),
    onSuccess: () => client.invalidateQueries({ queryKey: queryKeys.bloodRequests, exact: true }),
  });
}

export function useCancelBloodRequest(id: string) {
  const client = useQueryClient();

  return useMutation({
    mutationFn: () => apiRequest<string>(`/blood-requests/${id}/cancel`, { method: "PUT" }),
    // Also covers the list, and a request that was completed or cancelled elsewhere.
    onSettled: () => client.invalidateQueries({ queryKey: queryKeys.bloodRequests }),
  });
}

export function useInviteDonor(requestId: string) {
  const client = useQueryClient();

  return useMutation({
    mutationFn: (donorId: string) =>
      apiRequest<DonorMatch>(`/blood-requests/${requestId}/invite/${donorId}`, { method: "POST" }),
    onSettled: () => client.invalidateQueries({ queryKey: queryKeys.bloodRequest(requestId) }),
  });
}
