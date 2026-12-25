package usecase

import (
	"context"
	"strings"
	"time"

	"donor-service/app/internal/domain"
	"donor-service/app/internal/dto"
	"donor-service/app/internal/entity"

	"github.com/google/uuid"
)

type donorMatchUsecase struct {
	donorMatchRepository domain.DonorMatchRepository
	bloodReqRepo         domain.BloodRequestRepository
	userServiceRepo      domain.UserServiceHttpRepo
	geoapifyRepo         domain.GeoapifyRepository
}

func NewDonorMatchUsecase(
	donorMatchRepository domain.DonorMatchRepository,
	bloodReqRepo domain.BloodRequestRepository,
	userServiceRepo domain.UserServiceHttpRepo,
	geoapifyRepo domain.GeoapifyRepository,
) domain.DonorMatchUsecase {
	return &donorMatchUsecase{
		donorMatchRepository: donorMatchRepository,
		bloodReqRepo:         bloodReqRepo,
		userServiceRepo:      userServiceRepo,
		geoapifyRepo:         geoapifyRepo,
	}
}

var donorMatchTimeout = 10 * time.Second

func (u *donorMatchUsecase) Invite(
	ctx context.Context,
	requesterID uuid.UUID,
	bloodRequestID uuid.UUID,
	donorID uuid.UUID,
) (*entity.DonorMatch, error) {

	ctx, cancel := context.WithTimeout(
		ctx,
		donorMatchTimeout,
	)
	defer cancel()

	bloodRequest, err := u.bloodReqRepo.FindOne(
		ctx,
		requesterID,
		bloodRequestID,
	)
	if err != nil {
		return nil, err
	}

	if bloodRequest.RequesterID != requesterID {
		return nil, domain.ErrForbidden
	}

	if err := domain.CheckRequestOpen(bloodRequest.Status); err != nil {
		return nil, err
	}

	donorMatch, err := u.donorMatchRepository.GetByBloodRequestAndDonor(
		ctx,
		bloodRequestID,
		donorID,
	)
	if err != nil {
		return nil, err
	}

	if donorMatch.Status == "accepted" ||
		donorMatch.Status == "declined" {
		return nil, domain.ErrInvalidMatchStatus
	}

	if donorMatch.Status == "invited" {
		return donorMatch, nil
	}

	if err := u.donorMatchRepository.UpdateStatus(
		ctx,
		donorMatch.ID,
		donorMatch.Status,
		"invited",
	); err != nil {
		return nil, err
	}

	donorMatch.Status = "invited"

	return donorMatch, nil
}

func (u *donorMatchUsecase) Accept(
	ctx context.Context,
	donorID uuid.UUID,
	matchID uuid.UUID,
) (*entity.DonorMatch, error) {

	ctx, cancel := context.WithTimeout(
		ctx,
		serviceTimeOut,
	)
	defer cancel()

	donorMatch, err := u.donorMatchRepository.GetByID(
		ctx,
		matchID,
	)
	if err != nil {
		return nil, err
	}

	if donorMatch.DonorID != donorID {
		return nil, domain.ErrForbidden
	}

	if donorMatch.Status != "invited" {
		return nil, domain.ErrInvalidMatchStatus
	}

	bloodRequest, err := u.bloodReqRepo.GetById(
		ctx,
		donorMatch.BloodRequestID,
	)
	if err != nil {
		return nil, err
	}

	// The repository checks this again under a lock. Checking here first avoids
	// paying for a route that cannot be used.
	if err := domain.CheckRequestOpen(bloodRequest.Status); err != nil {
		return nil, err
	}

	acceptedCount, err := u.donorMatchRepository.CountAccepted(
		ctx,
		donorMatch.BloodRequestID,
	)
	if err != nil {
		return nil, err
	}

	if acceptedCount >= int64(bloodRequest.Quantity) {
		return nil, domain.ErrBloodRequestFulfilled
	}

	donorProfile, err := u.userServiceRepo.GetDonorProfile(
		ctx,
		donorMatch.DonorID,
	)
	if err != nil {
		return nil, err
	}

	routeReq := dto.GeoapifyRoutingRequest{
		OriginLat:      donorProfile.Latitude,
		OriginLon:      donorProfile.Longitude,
		DestinationLat: bloodRequest.Latitude,
		DestinationLon: bloodRequest.Longitude,
	}

	route, err := u.geoapifyRepo.GetGeoapifyRoute(
		ctx,
		&routeReq,
	)
	if err != nil {
		return nil, err
	}

	distanceKM := route.Distance

	if strings.EqualFold(route.DistanceUnits, "meters") {
		distanceKM = route.Distance / 1000
	}

	// The write gets its own time limit, because the external calls may have used
	// up most of the first one.
	writeCtx, cancelWrite := context.WithTimeout(
		context.WithoutCancel(ctx),
		donorMatchTimeout,
	)
	defer cancelWrite()

	return u.donorMatchRepository.Accept(
		writeCtx,
		donorMatch.ID,
		distanceKM,
	)
}

func (u *donorMatchUsecase) Decline(
	ctx context.Context,
	donorID uuid.UUID,
	matchID uuid.UUID,
) (*entity.DonorMatch, error) {

	ctx, cancel := context.WithTimeout(
		ctx,
		donorMatchTimeout,
	)
	defer cancel()

	donorMatch, err := u.donorMatchRepository.GetByID(
		ctx,
		matchID,
	)
	if err != nil {
		return nil, err
	}

	if donorMatch.DonorID != donorID {
		return nil, domain.ErrForbidden
	}

	if donorMatch.Status != "invited" {
		return nil, domain.ErrInvalidMatchStatus
	}

	if err := u.donorMatchRepository.UpdateStatus(
		ctx,
		donorMatch.ID,
		donorMatch.Status,
		"declined",
	); err != nil {
		return nil, err
	}

	donorMatch.Status = "declined"

	return donorMatch, nil
}

func (u *donorMatchUsecase) GetByDonorID(
	ctx context.Context,
	donorID uuid.UUID,
) ([]entity.DonorMatch, error) {
	ctx, cancel := context.WithTimeout(
		ctx,
		donorMatchTimeout,
	)
	defer cancel()

	return u.donorMatchRepository.GetByDonorID(
		ctx,
		donorID,
	)
}
