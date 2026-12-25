package domain

import "context"

type HealthRepository interface {
	Ping(ctx context.Context) error
}

type HealthUsecase interface {
	Check(ctx context.Context) error
}
