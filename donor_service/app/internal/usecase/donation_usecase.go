package usecase

import (
	"context"
	"time"

	"donor-service/app/internal/domain"
	"donor-service/app/internal/entity"

	"github.com/google/uuid"
)

type donationUsecase struct {
	donationRepo   domain.DonationRepository
	donorMatchRepo domain.DonorMatchRepository
	bloodReqRepo   domain.BloodRequestRepository
}

func NewDonationUsecase(
	donationRepo domain.DonationRepository,
	donorMatchRepo domain.DonorMatchRepository,
	bloodReqRepo domain.BloodRequestRepository,
) domain.DonationUsecase {
	return &donationUsecase{
		donationRepo:   donationRepo,
		donorMatchRepo: donorMatchRepo,
		bloodReqRepo:   bloodReqRepo,
	}
}

var donationTimeout = 10 * time.Second

func (u *donationUsecase) Create(
	ctx context.Context,
	requesterID uuid.UUID,
	req *domain.DonationReq,
) (*entity.Donation, error) {

	if req == nil ||
		req.BloodRequestID == uuid.Nil ||
		req.DonorMatchID == uuid.Nil {
		return nil, domain.ErrInvalidDonationInput
	}

	ctx, cancel := context.WithTimeout(
		ctx,
		donationTimeout,
	)
	defer cancel()

	_, err := u.bloodReqRepo.FindOne(
		ctx,
		requesterID,
		req.BloodRequestID,
	)
	if err != nil {
		return nil, err
	}

	donorMatch, err := u.donorMatchRepo.GetByID(
		ctx,
		req.DonorMatchID,
	)
	if err != nil {
		return nil, err
	}

	if donorMatch.BloodRequestID != req.BloodRequestID {
		return nil, domain.ErrInvalidDonationInput
	}

	if donorMatch.Status != "accepted" {
		return nil, domain.ErrDonorMatchNotAccepted
	}

	donation := &entity.Donation{
		ID:             uuid.New(),
		BloodRequestID: req.BloodRequestID,
		DonorID:        donorMatch.DonorID,
		DonorMatchID:   donorMatch.ID,
		Status:         "pending",
	}

	if err := u.donationRepo.Create(
		ctx,
		donation,
	); err != nil {
		return nil, err
	}

	return donation, nil
}

func (u *donationUsecase) Completed(
	ctx context.Context,
	requesterID uuid.UUID,
	donationID uuid.UUID,
) (*entity.Donation, error) {

	ctx, cancel := context.WithTimeout(
		ctx,
		donationTimeout,
	)
	defer cancel()

	return u.donationRepo.Complete(
		ctx,
		donationID,
		requesterID,
		time.Now(),
	)
}

func (u *donationUsecase) FindAll(
	ctx context.Context,
	requesterID uuid.UUID,
) ([]entity.Donation, error) {

	ctx, cancel := context.WithTimeout(
		ctx,
		donationTimeout,
	)
	defer cancel()

	return u.donationRepo.FindAllByRequesterID(
		ctx,
		requesterID,
	)
}
