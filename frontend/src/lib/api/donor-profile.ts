import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "./client";
import { queryKeys } from "./query-keys";
import type { DonorProfile } from "./types";

export function useDonorProfile() {
  return useQuery({
    queryKey: queryKeys.donorProfile,
    queryFn: ({ signal }) => apiRequest<DonorProfile>("/users/donor-profile", { signal }),
  });
}

/** Matching needs a blood type and a city, and the route to the hospital needs coordinates. */
export function isProfileComplete(profile: DonorProfile): boolean {
  return (
    profile.blood_type !== "" && profile.city !== "" && (profile.latitude !== 0 || profile.longitude !== 0)
  );
}
