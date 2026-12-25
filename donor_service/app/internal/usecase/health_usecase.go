package usecase

import (
	"context"
	"donor-service/app/internal/domain"
	"time"
)

const healthTimeout = 2 * time.Second

type healthUsecase struct {
	healthRepo domain.HealthRepository
}

func NewHealthUsecase(healthRepo domain.HealthRepository) domain.HealthUsecase {
	return &healthUsecase{
		healthRepo: healthRepo,
	}
}

func (u *healthUsecase) Check(ctx context.Context) error {
	ctx, cancel := context.WithTimeout(ctx, healthTimeout)
	defer cancel()

	return u.healthRepo.Ping(ctx)
}
