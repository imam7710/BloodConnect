package entity

import (
	"time"

	"github.com/google/uuid"
)

type DonorMatch struct {
	ID             uuid.UUID `gorm:"type:uuid;primaryKey" json:"id"`
	BloodRequestID uuid.UUID `gorm:"type:uuid;not null;uniqueIndex:idx_blood_request_donor,priority:1;index:idx_donor_matches_request_status,priority:1" json:"blood_request_id"`
	DonorID        uuid.UUID `gorm:"type:uuid;not null;uniqueIndex:idx_blood_request_donor,priority:2;index:idx_donor_matches_donor" json:"donor_id"`
	Status         string    `gorm:"not null;index:idx_donor_matches_request_status,priority:2" json:"status"`
	DistanceKM     float64   `json:"distance_km"`
	CreatedAt      time.Time `json:"created_at"`
	UpdatedAt      time.Time `json:"updated_at"`

	BloodRequest *BloodRequest `gorm:"foreignKey:BloodRequestID;references:ID" json:"blood_request,omitempty"`
}
