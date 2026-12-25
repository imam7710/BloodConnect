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

export type RequestStatus = "pending" | "completed" | "cancelled";

/** The backend stores urgency as free text. These are the values this app writes. */
export type Urgency = "normal" | "urgent" | "critical";

export type BloodRequest = {
  id: string;
  requester_id: string;
  blood_type: string;
  quantity: number;
  urgency: string;
  hospital_external_id: string;
  hospital_name: string;
  city: string;
  latitude: number;
  longitude: number;
  notes: string;
  status: RequestStatus;
  needed_at: string;
  created_at: string;
  updated_at: string;
  /** Sent only by GET /blood-requests/:id, and left out when there are none. */
  donor_matches?: DonorMatch[];
};

export type MatchStatus = "matched" | "invited" | "accepted" | "declined";

export type DonorMatch = {
  id: string;
  blood_request_id: string;
  donor_id: string;
  status: MatchStatus;
  /** Stays 0 until the donor accepts. */
  distance_km: number;
  created_at: string;
  updated_at: string;
  /** Sent only by GET /donor-matches/. */
  blood_request?: BloodRequest;
};

export type Hospital = {
  external_id: string;
  name: string;
  city: string;
  address: string;
  latitude: number;
  longitude: number;
};

/** GeoJSON order: each point is longitude, then latitude. */
export type RouteGeometry = {
  type: string;
  coordinates: number[][][] | null;
};

export type DonorRoute = {
  distance: number;
  distance_units: string;
  /** Seconds. */
  time: number;
  mode: string;
  geometry?: RouteGeometry;
};

export type DonationStatus = "pending" | "completed";

export type Donation = {
  id: string;
  blood_request_id: string;
  donor_id: string;
  donor_match_id: string;
  /** Set when the requester confirms the donation. */
  donation_date: string | null;
  status: DonationStatus;
  confirmed_by: string | null;
  created_at: string;
  updated_at: string;
};
