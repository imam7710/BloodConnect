package domain

import (
	"context"
	"errors"

	"donor-service/app/internal/entity"

	"github.com/google/uuid"
)

var (
	ErrDonorMatchNotFound    = errors.New("donor match not found")
	ErrForbidden             = errors.New("forbidden")
	ErrInvalidMatchStatus    = errors.New("invalid donor match status")
	ErrBloodRequestFulfilled = errors.New("blood request quantity already fulfilled")
)

// CheckRequestOpen returns an error when a blood request with this status no
// longer takes donors.
func CheckRequestOpen(status string) error {
	switch status {
	case "cancelled":
		return ErrBloodReqCancelled
	case "completed":
		return ErrBloodRequestFulfilled
	default:
		return nil
	}
}

type DonorMatchRepository interface {
	GetByID(
		ctx context.Context,
		id uuid.UUID,
	) (*entity.DonorMatch, error)

	GetByBloodRequestAndDonor(
		ctx context.Context,
		bloodRequestID uuid.UUID,
		donorID uuid.UUID,
	) (*entity.DonorMatch, error)

	// UpdateStatus changes the status only while it still equals from. It
	// returns ErrInvalidMatchStatus when another call changed it first.
	UpdateStatus(
		ctx context.Context,
		id uuid.UUID,
		from string,
		to string,
	) error

	// Accept marks an invited match as accepted, saves its distance and creates
	// its pending donation, or changes nothing. It fails when the blood request
	// is closed or already has enough donors.
	Accept(
		ctx context.Context,
		id uuid.UUID,
		distanceKM float64,
	) (*entity.DonorMatch, error)

	Create(ctx context.Context, donor *entity.DonorMatch) error

	CountAccepted(
		ctx context.Context,
		bloodRequestID uuid.UUID,
	) (int64, error)

	GetByDonorID(
		ctx context.Context,
		requesterID uuid.UUID,
	) ([]entity.DonorMatch, error)
}

type BloodRequestReader interface {
	GetByID(
		ctx context.Context,
		id uuid.UUID,
	) (*entity.BloodRequest, error)
}

type DonorMatchUsecase interface {
	Invite(
		ctx context.Context,
		requesterID uuid.UUID,
		bloodRequestID uuid.UUID,
		donorID uuid.UUID,
	) (*entity.DonorMatch, error)

	Accept(
		ctx context.Context,
		donorID uuid.UUID,
		matchID uuid.UUID,
	) (*entity.DonorMatch, error)

	Decline(
		ctx context.Context,
		donorID uuid.UUID,
		matchID uuid.UUID,
	) (*entity.DonorMatch, error)

	GetByDonorID(
		ctx context.Context,
		requesterID uuid.UUID,
	) ([]entity.DonorMatch, error)
}
