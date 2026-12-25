package usecase

import (
	"context"
	"donor-service/app/internal/domain"
	"donor-service/app/internal/entity"
	"donor-service/app/internal/helper"
	"log"
	"time"

	"github.com/google/uuid"
	"golang.org/x/sync/errgroup"
)

type bloodReqUsecase struct {
	bloodReqRepo    domain.BloodRequestRepository
	userServiceRepo domain.UserServiceHttpRepo
}

func NewBloodRequestUsecase(bloodReqRepo domain.BloodRequestRepository, userServiceRepo domain.UserServiceHttpRepo) domain.BloodRequestUsecase {
	return &bloodReqUsecase{
		bloodReqRepo:    bloodReqRepo,
		userServiceRepo: userServiceRepo,
	}
}

var timeOut = 10 * time.Second
var cronTimeOut = 5 * time.Minute

// serviceTimeOut covers operations that call user_service or Geoapify, retries included.
var serviceTimeOut = 20 * time.Second

const maxParallelSearches = 5

func (u *bloodReqUsecase) Create(ctx context.Context, userID uuid.UUID, req *domain.BloodRequestReq) (*entity.BloodRequest, error) {
	if req.BloodType == "" ||
		req.Quantity <= 0 ||
		req.Urgency == "" ||
		req.HospitalExternalID == "" ||
		req.HospitalName == "" ||
		req.City == "" ||
		req.NeededAt.IsZero() {
		return nil, domain.ErrInvalidInput
	}

	if !helper.IsValidBloodType(req.BloodType) {
		return nil, domain.ErrInvalidBloodType
	}

	if !helper.IsValidCoord(req.Latitude, req.Longitude) {
		return nil, domain.ErrInvalidCoord
	}

	if req.NeededAt.Before(time.Now()) {
		return nil, domain.ErrInvalidNeededAt
	}

	bloodReq := &entity.BloodRequest{
		ID:                 uuid.New(),
		RequesterID:        userID,
		BloodType:          req.BloodType,
		Quantity:           req.Quantity,
		Urgency:            req.Urgency,
		HospitalExternalID: req.HospitalExternalID,
		HospitalName:       req.HospitalName,
		City:               req.City,
		Latitude:           req.Latitude,
		Longitude:          req.Longitude,
		Notes:              req.Notes,
		Status:             "pending",
		NeededAt:           req.NeededAt,
	}

	createCtx, cancel := context.WithTimeout(ctx, timeOut)
	defer cancel()

	if err := u.bloodReqRepo.Create(createCtx, bloodReq); err != nil {
		return nil, err
	}

	// The request is already saved, so a failed search must not fail the call.
	// The scheduled job searches again for every pending request.
	if _, err := u.SearchMatches(ctx, "", userID, bloodReq.ID); err != nil {
		log.Printf("donor search for new blood request %s failed: %v", bloodReq.ID, err)
	}

	return bloodReq, nil
}

func (u *bloodReqUsecase) FindAll(ctx context.Context, userID uuid.UUID) ([]entity.BloodRequest, error) {
	ctx, cancel := context.WithTimeout(ctx, timeOut)
	defer cancel()

	return u.bloodReqRepo.FindAll(ctx, userID)
}

func (u *bloodReqUsecase) FindOne(ctx context.Context, userID uuid.UUID, BloodRequestID uuid.UUID) (*entity.BloodRequest, error) {
	ctx, cancel := context.WithTimeout(ctx, timeOut)
	defer cancel()

	return u.bloodReqRepo.FindOne(ctx, userID, BloodRequestID)
}

func (u *bloodReqUsecase) Cancel(ctx context.Context, userID uuid.UUID, BloodRequestID uuid.UUID) error {
	ctx, cancel := context.WithTimeout(ctx, timeOut)
	defer cancel()

	return u.bloodReqRepo.Cancel(ctx, userID, BloodRequestID)
}

func (u *bloodReqUsecase) GetMatches(ctx context.Context, BloodRequestID uuid.UUID) ([]entity.DonorMatch, error) {
	ctx, cancel := context.WithTimeout(ctx, timeOut)
	defer cancel()

	_, err := u.bloodReqRepo.GetById(ctx, BloodRequestID)
	if err != nil {
		return nil, err
	}

	return nil, nil
}

func (u *bloodReqUsecase) SearchMatches(ctx context.Context, token string, userID uuid.UUID, BloodRequestID uuid.UUID) ([]entity.DonorProfile, error) {
	ctx, cancel := context.WithTimeout(ctx, serviceTimeOut)
	defer cancel()

	bloodReq, err := u.bloodReqRepo.FindOne(ctx, userID, BloodRequestID)
	if err != nil {
		return nil, err
	}

	filter := domain.SearchMatchesRequest{
		BloodType: bloodReq.BloodType,
		City:      bloodReq.City,
	}

	matches, err := u.userServiceRepo.SearchMatches(ctx, token, &filter)
	if err != nil {
		return nil, err
	}

	if len(matches) > 0 {
		err = u.bloodReqRepo.CreateMatches(ctx, bloodReq.ID, matches)
		if err != nil {
			return nil, err
		}
	}

	return matches, nil
}

func (u *bloodReqUsecase) ProcessDonorMatches(ctx context.Context) error {
	ctx, cancel := context.WithTimeout(ctx, cronTimeOut)
	defer cancel()

	pendingReqs, err := u.bloodReqRepo.GetPendingReqs(ctx)
	if err != nil {
		return err
	}
	if len(pendingReqs) == 0 {
		return nil
	}

	var group errgroup.Group
	group.SetLimit(maxParallelSearches)

	for _, req := range pendingReqs {
		if ctx.Err() != nil {
			break
		}

		group.Go(func() error {
			if err := u.matchDonors(ctx, req); err != nil {
				log.Printf("donor search for blood request %s failed: %v", req.ID, err)
			}
			return nil
		})
	}
	_ = group.Wait()

	return ctx.Err()
}

func (u *bloodReqUsecase) matchDonors(ctx context.Context, req entity.BloodRequest) error {
	matches, err := u.userServiceRepo.SearchMatches(ctx, "", &domain.SearchMatchesRequest{
		BloodType: req.BloodType,
		City:      req.City,
	})
	if err != nil || len(matches) == 0 {
		return err
	}

	return u.bloodReqRepo.CreateMatches(ctx, req.ID, matches)
}
