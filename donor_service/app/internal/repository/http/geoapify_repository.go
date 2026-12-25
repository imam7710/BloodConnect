package http

import (
	"context"
	"donor-service/app/internal/config"
	"donor-service/app/internal/domain"
	"donor-service/app/internal/dto"
	"fmt"

	"github.com/go-resty/resty/v2"
)

type geoapifyHttpRepo struct {
	client *resty.Client
	apiKey string
}

func NewGeoapifyHttpRepo(
	cfg config.ServicesConfig,
) domain.GeoapifyRepository {

	return &geoapifyHttpRepo{
		client: newClient("https://api.geoapify.com"),
		apiKey: cfg.GeoapifyAPIKey,
	}
}

func (r *geoapifyHttpRepo) GetGeoapifyHospitals(
	ctx context.Context,
	city string,
) ([]domain.GeoapifyHospital, error) {

	// 1. Cari kota dulu untuk mendapatkan place_id
	var geoRes dto.GeoapifyGeocodingResponse

	res, err := r.client.R().
		SetContext(ctx).
		SetQueryParams(map[string]string{
			"text":   city,
			"type":   "city",
			"filter": "countrycode:id",
			"limit":  "1",
			"format": "json",
			"apiKey": r.apiKey,
		}).
		SetResult(&geoRes).
		Get("/v1/geocode/search")

	if err := checkResponse("geoapify", res, err); err != nil {
		return nil, err
	}

	if len(geoRes.Results) == 0 {
		return []domain.GeoapifyHospital{}, nil
	}

	placeID := geoRes.Results[0].PlaceID

	// 2. Cari rumah sakit di area kota tersebut
	var placesRes dto.GeoapifyPlacesResponse

	res, err = r.client.R().
		SetContext(ctx).
		SetQueryParams(map[string]string{
			"categories": "healthcare.hospital",
			"filter":     fmt.Sprintf("place:%s", placeID),
			"limit":      "20",
			"lang":       "id",
			"apiKey":     r.apiKey,
		}).
		SetResult(&placesRes).
		Get("/v2/places")

	if err := checkResponse("geoapify", res, err); err != nil {
		return nil, err
	}

	geoapifys := make([]domain.GeoapifyHospital, 0)

	for _, feature := range placesRes.Features {
		prop := feature.Properties

		geoapifys = append(geoapifys, domain.GeoapifyHospital{
			ExternalID: prop.PlaceID,
			Name:       prop.Name,
			City:       prop.City,
			Address:    prop.Formatted,
			Latitude:   prop.Latitude,
			Longitude:  prop.Longitude,
		})
	}

	return geoapifys, nil
}

func (r *geoapifyHttpRepo) GetGeoapifyRoute(ctx context.Context, req *dto.GeoapifyRoutingRequest) (*domain.GeoapifyRoute, error) {
	var routingRes dto.GeoapifyRoutingResponse

	waypoints := fmt.Sprintf("%f,%f|%f,%f",
		req.OriginLat,
		req.OriginLon,
		req.DestinationLat,
		req.DestinationLon,
	)

	res, err := r.client.R().
		SetContext(ctx).
		SetQueryParams(map[string]string{
			"waypoints": waypoints,
			"mode":      "drive",
			"apiKey":    r.apiKey,
		}).
		SetResult(&routingRes).
		Get("/v1/routing")

	if err := checkResponse("geoapify", res, err); err != nil {
		return nil, err
	}

	if len(routingRes.Features) == 0 {
		return nil, fmt.Errorf("geoapify: %w: no route in response", domain.ErrUpstreamUnavailable)
	}

	routeProperties := routingRes.Features[0].Properties
	routeGeometry := routingRes.Features[0].Geometry

	return &domain.GeoapifyRoute{
		Distance:      routeProperties.Distance,
		DistanceUnits: routeProperties.DistanceUnits,
		Time:          routeProperties.Time,
		Mode:          "Drive",
		Geometry: domain.RouteGeometry{
			Type:        routeGeometry.Type,
			Coordinates: routeGeometry.Coordinates,
		},
	}, nil
}
