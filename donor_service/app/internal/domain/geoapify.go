package domain

import (
	"context"
	"donor-service/app/internal/dto"

	"github.com/google/uuid"
)

type GeoapifyHospital struct {
	ExternalID string  `json:"external_id"`
	Name       string  `json:"name"`
	City       string  `json:"city"`
	Address    string  `json:"address"`
	Latitude   float64 `json:"latitude"`
	Longitude  float64 `json:"longitude"`
}

type GeoapifyRoute struct {
	Distance      float64       `json:"distance"`
	DistanceUnits string        `json:"distance_units"`
	Time          float64       `json:"time"`
	Mode          string        `json:"mode"`
	Geometry      RouteGeometry `json:"geometry"`
}

// RouteGeometry is a GeoJSON MultiLineString. Each point is longitude, then latitude.
type RouteGeometry struct {
	Type        string        `json:"type" example:"MultiLineString"`
	Coordinates [][][]float64 `json:"coordinates"`
}

type GeoapifyRepository interface {
	GetGeoapifyHospitals(
		ctx context.Context,
		city string,
	) ([]GeoapifyHospital, error)

	GetGeoapifyRoute(ctx context.Context, req *dto.GeoapifyRoutingRequest) (*GeoapifyRoute, error)
}

type GeoapifyUsecase interface {
	GetGeoapifyHospitals(
		ctx context.Context,
		city string,
	) ([]GeoapifyHospital, error)

	// GetGeoapifyRoute is only for the donor of the match, because the route
	// starts at the donor's location.
	GetGeoapifyRoute(ctx context.Context, donorID uuid.UUID, donorMatchID uuid.UUID) (*GeoapifyRoute, error)
}
