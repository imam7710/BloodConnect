import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "./client";
import { queryKeys } from "./query-keys";
import type { Hospital } from "./types";

/** Runs only once a city is given. The backend returns at most 20 hospitals. */
export function useHospitals(city: string) {
  return useQuery({
    queryKey: queryKeys.hospitals(city),
    enabled: city !== "",
    staleTime: Infinity,
    queryFn: async ({ signal }) => {
      const query = new URLSearchParams({ city });
      const hospitals = (await apiRequest<Hospital[] | null>(`/hospitals?${query}`, { signal })) ?? [];
      // Some map entries have no name, and a blood request needs one.
      return hospitals.filter((hospital) => hospital.name !== "");
    },
  });
}
