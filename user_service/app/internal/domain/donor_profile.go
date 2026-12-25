package domain

import (
	"context"
	"errors"
	"user-service/app/internal/dto"
	"user-service/app/internal/entity"

	"github.com/google/uuid"
)

var (
	ErrProfileNotFound = errors.New("profile not found")
)

type DonorProfileRepository interface {
	GetProfile(ctx context.Context, userID uuid.UUID) (*entity.DonorProfile, error)
	Update(ctx context.Context, req *entity.DonorProfile) error
	Search(ctx context.Context, bloodType, city string) ([]entity.DonorProfile, error)
	GetByID(ctx context.Context, ID uuid.UUID) (*entity.DonorProfile, error)
}

type DonorProfileUsecase interface {
	GetProfile(userID uuid.UUID) (*dto.DonorProfileResponse, error)
	Update(userID uuid.UUID, req *dto.UpdateProfileRequest) (*dto.DonorProfileResponse, error)
	Search(req *dto.SearchProfileRequest) ([]dto.DonorProfileResponse, error)
	GetByID(ID uuid.UUID) (*dto.DonorProfileResponse, error)
}
