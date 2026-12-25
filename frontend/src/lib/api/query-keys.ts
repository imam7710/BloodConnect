export const queryKeys = {
  donorProfile: ["donor-profile"] as const,
  bloodRequests: ["blood-requests"] as const,
  bloodRequest: (id: string) => ["blood-requests", id] as const,
  matchedDonors: (id: string) => ["matched-donors", id] as const,
  invitations: ["donor-matches"] as const,
  hospitals: (city: string) => ["hospitals", city.toLowerCase()] as const,
};
