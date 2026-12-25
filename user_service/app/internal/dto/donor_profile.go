package dto

import (
	"time"
	"user-service/app/internal/entity"

	"github.com/google/uuid"
)

type UpdateProfileRequest struct {
	BloodType   *string  `json:"blood_type,omitempty"`
	City        *string  `json:"city,omitempty"`
	Latitude    *float64 `json:"latitude,omitempty"`
	Longitude   *float64 `json:"longitude,omitempty"`
	IsAvailable *bool    `json:"is_available,omitempty"`
}

type SearchProfileRequest struct {
	BloodType string `query:"blood_type"`
	City      string `query:"city"`
}

// DonorProfileResponse is also read by donor_service, so its JSON fields must
// stay in step with that service's DonorProfile.
type DonorProfileResponse struct {
	ID               uuid.UUID  `json:"id"`
	UserID           uuid.UUID  `json:"user_id"`
	BloodType        string     `json:"blood_type"`
	City             string     `json:"city"`
	Latitude         float64    `json:"latitude"`
	Longitude        float64    `json:"longitude"`
	IsAvailable      bool       `json:"is_available"`
	LastDonationDate *time.Time `json:"last_donation_date,omitempty"`
	CreatedAt        time.Time  `json:"created_at"`
	UpdatedAt        time.Time  `json:"updated_at"`
}

func NewDonorProfileResponse(profile *entity.DonorProfile) *DonorProfileResponse {
	return &DonorProfileResponse{
		ID:               profile.ID,
		UserID:           profile.UserID,
		BloodType:        profile.BloodType,
		City:             profile.City,
		Latitude:         profile.Latitude,
		Longitude:        profile.Longitude,
		IsAvailable:      profile.IsAvailable,
		LastDonationDate: profile.LastDonationDate,
		CreatedAt:        profile.CreatedAt,
		UpdatedAt:        profile.UpdatedAt,
	}
}

func NewDonorProfileResponses(profiles []entity.DonorProfile) []DonorProfileResponse {
	responses := make([]DonorProfileResponse, 0, len(profiles))
	for i := range profiles {
		responses = append(responses, *NewDonorProfileResponse(&profiles[i]))
	}

	return responses
}
