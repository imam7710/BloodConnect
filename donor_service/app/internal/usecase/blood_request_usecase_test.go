package usecase

import (
	"context"
	"sync/atomic"
	"testing"
	"time"

	"donor-service/app/internal/domain"
	"donor-service/app/internal/entity"

	"github.com/google/uuid"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/mock"
	"github.com/stretchr/testify/require"
)

func validBloodRequest() *domain.BloodRequestReq {
	return &domain.BloodRequestReq{
		BloodType:          "A+",
		Quantity:           2,
		Urgency:            "high",
		HospitalExternalID: "place-1",
		HospitalName:       "RS Contoh",
		City:               "Bekasi",
		Latitude:           -6.2,
		Longitude:          106.9,
		NeededAt:           time.Now().Add(24 * time.Hour),
	}
}

// Permintaan sudah tersimpan, jadi gangguan user_service tidak boleh menggagalkannya.
func TestBloodRequestUsecase_Create_SurvivesDonorSearchFailure(t *testing.T) {
	bloodReqRepo := new(MockBloodRequestRepository)
	userServiceRepo := new(MockUserServiceHttpRepo)
	userID := uuid.New()

	bloodReqRepo.On("Create", mock.Anything, mock.Anything).Return(nil).Once()
	bloodReqRepo.On("FindOne", mock.Anything, userID, mock.Anything).
		Return(&entity.BloodRequest{BloodType: "A+", City: "Bekasi"}, nil).Once()
	userServiceRepo.On("SearchMatches", mock.Anything, "", mock.Anything).
		Return(nil, domain.ErrUpstreamUnavailable).Once()

	uc := NewBloodRequestUsecase(bloodReqRepo, userServiceRepo)
	result, err := uc.Create(context.Background(), userID, validBloodRequest())

	require.NoError(t, err)
	assert.Equal(t, "pending", result.Status)
	bloodReqRepo.AssertExpectations(t)
	userServiceRepo.AssertExpectations(t)
}

func TestBloodRequestUsecase_Create_InvalidBloodType(t *testing.T) {
	req := validBloodRequest()
	req.BloodType = "Z+"

	uc := NewBloodRequestUsecase(new(MockBloodRequestRepository), new(MockUserServiceHttpRepo))
	_, err := uc.Create(context.Background(), uuid.New(), req)

	assert.ErrorIs(t, err, domain.ErrInvalidBloodType)
}

func TestBloodRequestUsecase_ProcessDonorMatches_LimitsParallelSearches(t *testing.T) {
	bloodReqRepo := new(MockBloodRequestRepository)
	userServiceRepo := new(MockUserServiceHttpRepo)

	pending := make([]entity.BloodRequest, 4*maxParallelSearches)
	for i := range pending {
		pending[i] = entity.BloodRequest{ID: uuid.New(), BloodType: "A+", City: "Bekasi"}
	}
	donors := []entity.DonorProfile{{ID: uuid.New()}}

	var running, highest atomic.Int32
	bloodReqRepo.On("GetPendingReqs", mock.Anything).Return(pending, nil).Once()
	userServiceRepo.On("SearchMatches", mock.Anything, "", mock.Anything).
		Run(func(mock.Arguments) {
			now := running.Add(1)
			defer running.Add(-1)
			for {
				seen := highest.Load()
				if now <= seen || highest.CompareAndSwap(seen, now) {
					break
				}
			}
			time.Sleep(5 * time.Millisecond)
		}).
		Return(donors, nil)
	for _, req := range pending {
		bloodReqRepo.On("CreateMatches", mock.Anything, req.ID, donors).Return(nil).Once()
	}

	uc := NewBloodRequestUsecase(bloodReqRepo, userServiceRepo)

	require.NoError(t, uc.ProcessDonorMatches(context.Background()))
	assert.LessOrEqual(t, highest.Load(), int32(maxParallelSearches))
	bloodReqRepo.AssertExpectations(t)
}

func TestBloodRequestUsecase_ProcessDonorMatches_StopsWhenCancelled(t *testing.T) {
	bloodReqRepo := new(MockBloodRequestRepository)
	userServiceRepo := new(MockUserServiceHttpRepo)
	ctx, cancel := context.WithCancel(context.Background())

	bloodReqRepo.On("GetPendingReqs", mock.Anything).
		Run(func(mock.Arguments) { cancel() }).
		Return([]entity.BloodRequest{{ID: uuid.New()}}, nil).Once()

	uc := NewBloodRequestUsecase(bloodReqRepo, userServiceRepo)

	assert.ErrorIs(t, uc.ProcessDonorMatches(ctx), context.Canceled)
	userServiceRepo.AssertNotCalled(t, "SearchMatches", mock.Anything, mock.Anything, mock.Anything)
}
