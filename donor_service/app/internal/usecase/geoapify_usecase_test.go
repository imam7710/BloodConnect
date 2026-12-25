package usecase

import (
	"context"
	"testing"

	"donor-service/app/internal/domain"
	"donor-service/app/internal/dto"
	"donor-service/app/internal/entity"

	"github.com/google/uuid"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/mock"
	"github.com/stretchr/testify/require"
)

func TestGeoapifyUsecase_GetGeoapifyRoute(t *testing.T) {
	match := &entity.DonorMatch{ID: uuid.New(), DonorID: uuid.New(), BloodRequestID: uuid.New()}

	setup := func() (domain.GeoapifyUsecase, *MockGeoapifyRepository, *MockUserServiceHttpRepo) {
		geoapifyRepo := new(MockGeoapifyRepository)
		donorMatchRepo := new(MockDonorMatchRepository)
		userServiceRepo := new(MockUserServiceHttpRepo)
		bloodReqRepo := new(MockBloodRequestRepository)
		donorMatchRepo.On("GetByID", mock.Anything, match.ID).Return(match, nil)
		bloodReqRepo.
			On("GetById", mock.Anything, match.BloodRequestID).
			Return(&entity.BloodRequest{Latitude: -6.2, Longitude: 106.8}, nil)

		return NewGeoapifyUsecase(geoapifyRepo, donorMatchRepo, userServiceRepo, bloodReqRepo), geoapifyRepo, userServiceRepo
	}

	t.Run("invited donor", func(t *testing.T) {
		uc, geoapifyRepo, userServiceRepo := setup()
		expected := &domain.GeoapifyRoute{Distance: 5230}
		userServiceRepo.
			On("GetDonorProfile", mock.Anything, match.DonorID).
			Return(&entity.DonorProfile{Latitude: -6.3, Longitude: 106.9}, nil)
		geoapifyRepo.
			On("GetGeoapifyRoute", mock.Anything, &dto.GeoapifyRoutingRequest{
				OriginLat: -6.3, OriginLon: 106.9, DestinationLat: -6.2, DestinationLon: 106.8,
			}).
			Return(expected, nil)

		route, err := uc.GetGeoapifyRoute(context.Background(), match.DonorID, match.ID)

		require.NoError(t, err)
		assert.Equal(t, expected, route)
	})

	t.Run("anyone else", func(t *testing.T) {
		uc, geoapifyRepo, userServiceRepo := setup()

		route, err := uc.GetGeoapifyRoute(context.Background(), uuid.New(), match.ID)

		assert.Nil(t, route)
		assert.ErrorIs(t, err, domain.ErrForbidden)
		userServiceRepo.AssertNotCalled(t, "GetDonorProfile")
		geoapifyRepo.AssertNotCalled(t, "GetGeoapifyRoute")
	})
}
