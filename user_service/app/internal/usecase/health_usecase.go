package usecase

import (
	"context"
	"time"
	"user-service/app/internal/domain"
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
