package domain

import (
	"context"
	"errors"
	"time"

	"donor-service/app/internal/entity"

	"github.com/google/uuid"
)

var (
	ErrDonationNotFound      = errors.New("donation not found")
	ErrInvalidDonationInput  = errors.New("invalid donation input")
	ErrInvalidDonationStatus = errors.New("invalid donation status")
	ErrDonorMatchNotAccepted = errors.New("donor match is not accepted")
	ErrDonationExists        = errors.New("donor match already has a donation")
)

type DonationReq struct {
	BloodRequestID uuid.UUID `json:"blood_request_id"`
	DonorMatchID   uuid.UUID `json:"donor_match_id"`
}

type DonationRepository interface {
	// Create adds a donation unless its match already has one or its blood
	// request is cancelled.
	Create(
		ctx context.Context,
		donation *entity.Donation,
	) error

	FindOne(
		ctx context.Context,
		donation uuid.UUID,
	) (*entity.Donation, error)

	// Complete marks a pending donation as completed. It also completes the
	// blood request once enough donors have donated.
	Complete(
		ctx context.Context,
		donationID uuid.UUID,
		requesterID uuid.UUID,
		donationDate time.Time,
	) (*entity.Donation, error)

	FindAllByRequesterID(
		ctx context.Context,
		requesterID uuid.UUID,
	) ([]entity.Donation, error)
}

type DonationUsecase interface {
	Create(
		ctx context.Context,
		requesterID uuid.UUID,
		req *DonationReq,
	) (*entity.Donation, error)

	Completed(
		ctx context.Context,
		requesterID uuid.UUID,
		donationID uuid.UUID,
	) (*entity.Donation, error)

	FindAll(
		ctx context.Context,
		requesterID uuid.UUID,
	) ([]entity.Donation, error)
}
