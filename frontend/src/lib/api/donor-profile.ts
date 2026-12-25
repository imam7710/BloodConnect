import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "./client";
import { queryKeys } from "./query-keys";
import type { DonorProfile } from "./types";

export type DonorProfileUpdate = Partial<
  Pick<DonorProfile, "blood_type" | "city" | "latitude" | "longitude" | "is_available">
>;

export function useDonorProfile() {
  return useQuery({
    queryKey: queryKeys.donorProfile,
    queryFn: ({ signal }) => apiRequest<DonorProfile>("/users/donor-profile", { signal }),
  });
}

/** The change shows at once and is undone if the server rejects it. */
export function useUpdateDonorProfile() {
  const client = useQueryClient();

  return useMutation({
    mutationFn: (update: DonorProfileUpdate) =>
      apiRequest<DonorProfile>("/users/donor-profile", { method: "PUT", body: update }),
    onMutate: async (update) => {
      await client.cancelQueries({ queryKey: queryKeys.donorProfile });
      const previous = client.getQueryData<DonorProfile>(queryKeys.donorProfile);
      if (previous) {
        client.setQueryData<DonorProfile>(queryKeys.donorProfile, { ...previous, ...update });
      }
      return { previous };
    },
    onError: (_error, _update, context) => {
      client.setQueryData(queryKeys.donorProfile, context?.previous);
    },
    onSuccess: (profile) => {
      client.setQueryData(queryKeys.donorProfile, profile);
    },
  });
}

/** Matching needs a blood type and a city, and the route to the hospital needs coordinates. */
export function isProfileComplete(profile: DonorProfile): boolean {
  return (
    profile.blood_type !== "" && profile.city !== "" && (profile.latitude !== 0 || profile.longitude !== 0)
  );
}
