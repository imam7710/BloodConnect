package http

import (
	"context"
	"donor-service/app/internal/config"
	"donor-service/app/internal/domain"
	"donor-service/app/internal/dto"
	"donor-service/app/internal/entity"
	"fmt"

	"github.com/google/uuid"

	"github.com/go-resty/resty/v2"
)

type userServiceHttpRepo struct {
	client       *resty.Client
	serviceToken string
}

func NewUserServiceHttpRepo(cfg config.ServicesConfig) domain.UserServiceHttpRepo {
	baseURL := fmt.Sprintf("%s:%s", cfg.UserURL, cfg.UserPort)

	return &userServiceHttpRepo{
		client:       newClient(baseURL),
		serviceToken: cfg.ServiceToken,
	}
}

func (r *userServiceHttpRepo) SearchMatches(ctx context.Context, token string, req *domain.SearchMatchesRequest) ([]entity.DonorProfile, error) {
	var apiRes dto.MatchSearchResponse

	queryParams := map[string]string{}
	if req.BloodType != "" {
		queryParams["blood_type"] = req.BloodType
	}
	if req.City != "" {
		queryParams["city"] = req.City
	}

	res, err := r.client.R().
		SetHeader("Authorization", r.serviceToken).SetContext(ctx).SetQueryParams(queryParams).
		SetResult(&apiRes).
		Get("/api/v1/users/donor-profile/search")
	if err := checkResponse("user_service", res, err); err != nil {
		return nil, err
	}

	if len(apiRes.Data) == 0 {
		return []entity.DonorProfile{}, nil
	}

	return apiRes.Data, nil
}

func (r *userServiceHttpRepo) GetDonorProfile(ctx context.Context, donor_id uuid.UUID) (*entity.DonorProfile, error) {
	var apiRes dto.GetDonorResponse
	res, err := r.client.R().
		SetHeader("Authorization", r.serviceToken).SetContext(ctx).
		SetResult(&apiRes).
		Get("/api/v1/users/donor-profile/" + donor_id.String())
	if err := checkResponse("user_service", res, err); err != nil {
		return nil, err
	}

	if apiRes.Data == nil {
		return nil, fmt.Errorf("user_service: %w: no donor profile in response", domain.ErrUpstreamUnavailable)
	}

	return apiRes.Data, nil
}
