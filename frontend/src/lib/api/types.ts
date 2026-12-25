/** Mirrors DonorProfileResponse in user_service. New accounts have empty strings and 0 coordinates. */
export type DonorProfile = {
  id: string;
  user_id: string;
  blood_type: string;
  city: string;
  latitude: number;
  longitude: number;
  is_available: boolean;
  last_donation_date?: string;
  created_at: string;
  updated_at: string;
};
