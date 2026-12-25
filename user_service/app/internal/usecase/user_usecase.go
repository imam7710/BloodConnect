package usecase

import (
	"errors"
	"strings"
	"user-service/app/internal/domain"
	"user-service/app/internal/dto"
	"user-service/app/internal/entity"
	"user-service/app/internal/helper"

	"github.com/google/uuid"

	"golang.org/x/crypto/bcrypt"
)

type userUsecase struct {
	userRepository domain.UserRepository
}

func NewUserUsecase(userRepository domain.UserRepository) domain.UserUsecase {
	return &userUsecase{
		userRepository: userRepository,
	}
}

func (u *userUsecase) Register(req dto.RegisterRequest) (*dto.UserResponse, error) {
	if strings.TrimSpace(req.Name) == "" ||
		strings.TrimSpace(req.Email) == "" ||
		strings.TrimSpace(req.Phone) == "" ||
		strings.TrimSpace(req.Password) == "" {
		return nil, domain.ErrInvalidInput
	}

	if len(req.Password) < 8 {
		return nil, domain.ErrInvalidInput
	}

	_, err := u.userRepository.GetByEmail(req.Email)
	if err == nil {
		return nil, domain.ErrEmailExists
	}
	if !errors.Is(err, domain.ErrUserNotFound) {
		return nil, err
	}

	hashedPassword, err := bcrypt.GenerateFromPassword(
		[]byte(req.Password),
		bcrypt.DefaultCost,
	)
	if err != nil {
		return nil, err
	}

	userID := uuid.New()
	user := &entity.User{
		ID:       userID,
		Name:     req.Name,
		Email:    req.Email,
		Password: string(hashedPassword),
		Phone:    req.Phone,
		Role:     "user",
		DonorProfile: &entity.DonorProfile{
			ID:     uuid.New(),
			UserID: userID,
		},
	}

	if err := u.userRepository.Create(user); err != nil {
		return nil, err
	}

	return dto.NewUserResponse(user), nil
}

func (u *userUsecase) Login(req dto.LoginRequest) (string, error) {
	user, err := u.userRepository.GetByEmail(req.Email)
	if err != nil {
		if errors.Is(err, domain.ErrUserNotFound) {
			return "", domain.ErrInvalidCredentials
		}
		return "", err
	}

	if err := bcrypt.CompareHashAndPassword(
		[]byte(user.Password),
		[]byte(req.Password),
	); err != nil {
		if errors.Is(err, bcrypt.ErrMismatchedHashAndPassword) {
			return "", domain.ErrInvalidCredentials
		}
		return "", err
	}

	token, err := helper.GenerateToken(user)
	if err != nil {
		return "", err
	}

	return token, nil
}
