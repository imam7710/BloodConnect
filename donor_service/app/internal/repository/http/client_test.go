package http

import (
	"context"
	"donor-service/app/internal/config"
	"donor-service/app/internal/domain"
	"donor-service/app/internal/dto"
	nethttp "net/http"
	"net/http/httptest"
	"strings"
	"sync/atomic"
	"testing"
	"time"

	"github.com/google/uuid"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

const testAPIKey = "secret-api-key"

func newTestServer(t *testing.T, handler func(attempt int32, w nethttp.ResponseWriter, r *nethttp.Request)) (string, *atomic.Int32) {
	t.Helper()

	var attempts atomic.Int32
	server := httptest.NewServer(nethttp.HandlerFunc(func(w nethttp.ResponseWriter, r *nethttp.Request) {
		handler(attempts.Add(1), w, r)
	}))
	t.Cleanup(server.Close)

	return server.URL, &attempts
}

func newTestGeoapify(baseURL string) *geoapifyHttpRepo {
	client := newClient(baseURL).
		SetRetryWaitTime(time.Millisecond).
		SetRetryMaxWaitTime(2 * time.Millisecond)

	return &geoapifyHttpRepo{client: client, apiKey: testAPIKey}
}

func writeJSON(w nethttp.ResponseWriter, body string) {
	w.Header().Set("Content-Type", "application/json")
	_, _ = w.Write([]byte(body))
}

func TestClient_RetriesServerErrorThenSucceeds(t *testing.T) {
	url, attempts := newTestServer(t, func(attempt int32, w nethttp.ResponseWriter, _ *nethttp.Request) {
		if attempt <= maxRetries {
			w.WriteHeader(nethttp.StatusServiceUnavailable)
			return
		}
		writeJSON(w, `{"features":[{"properties":{"distance":1200,"distance_units":"meters","time":60}}]}`)
	})

	route, err := newTestGeoapify(url).GetGeoapifyRoute(context.Background(), &dto.GeoapifyRoutingRequest{})

	require.NoError(t, err)
	assert.Equal(t, 1200.0, route.Distance)
	assert.Equal(t, int32(maxRetries+1), attempts.Load())
}

func TestClient_StopsAfterLastRetry(t *testing.T) {
	url, attempts := newTestServer(t, func(_ int32, w nethttp.ResponseWriter, _ *nethttp.Request) {
		w.WriteHeader(nethttp.StatusInternalServerError)
	})

	_, err := newTestGeoapify(url).GetGeoapifyHospitals(context.Background(), "Bekasi")

	assert.ErrorIs(t, err, domain.ErrUpstreamUnavailable)
	assert.Equal(t, int32(maxRetries+1), attempts.Load())
}

func TestClient_DoesNotRetryClientError(t *testing.T) {
	url, attempts := newTestServer(t, func(_ int32, w nethttp.ResponseWriter, _ *nethttp.Request) {
		w.WriteHeader(nethttp.StatusUnauthorized)
	})

	_, err := newTestGeoapify(url).GetGeoapifyRoute(context.Background(), &dto.GeoapifyRoutingRequest{})

	assert.ErrorIs(t, err, domain.ErrUpstreamUnavailable)
	assert.Equal(t, int32(1), attempts.Load())
}

func TestClient_TimeoutIsRetriedAndHidesAPIKey(t *testing.T) {
	url, attempts := newTestServer(t, func(_ int32, _ nethttp.ResponseWriter, r *nethttp.Request) {
		select {
		case <-r.Context().Done():
		case <-time.After(time.Second):
		}
	})
	repo := newTestGeoapify(url)
	repo.client.SetTimeout(30 * time.Millisecond)

	_, err := repo.GetGeoapifyRoute(context.Background(), &dto.GeoapifyRoutingRequest{})

	assert.ErrorIs(t, err, domain.ErrUpstreamTimeout)
	assert.NotContains(t, err.Error(), testAPIKey)
	assert.Equal(t, int32(maxRetries+1), attempts.Load())
}

func TestClient_ConnectionErrorHidesAPIKey(t *testing.T) {
	server := httptest.NewServer(nethttp.NotFoundHandler())
	server.Close()

	_, err := newTestGeoapify(server.URL).GetGeoapifyRoute(context.Background(), &dto.GeoapifyRoutingRequest{})

	assert.ErrorIs(t, err, domain.ErrUpstreamUnavailable)
	assert.NotContains(t, err.Error(), testAPIKey)
}

func TestClient_CallerDeadlineEndsRetries(t *testing.T) {
	url, _ := newTestServer(t, func(_ int32, w nethttp.ResponseWriter, _ *nethttp.Request) {
		w.WriteHeader(nethttp.StatusBadGateway)
	})
	repo := newTestGeoapify(url)
	repo.client.SetRetryWaitTime(5 * time.Second).SetRetryMaxWaitTime(5 * time.Second)

	ctx, cancel := context.WithTimeout(context.Background(), 50*time.Millisecond)
	defer cancel()
	started := time.Now()
	_, err := repo.GetGeoapifyRoute(ctx, &dto.GeoapifyRoutingRequest{})

	assert.ErrorIs(t, err, domain.ErrUpstreamTimeout)
	assert.Less(t, time.Since(started), 2*time.Second)
}

func TestGeoapify_EmptyRouteIsAnError(t *testing.T) {
	url, _ := newTestServer(t, func(_ int32, w nethttp.ResponseWriter, _ *nethttp.Request) {
		writeJSON(w, `{"features":[]}`)
	})

	_, err := newTestGeoapify(url).GetGeoapifyRoute(context.Background(), &dto.GeoapifyRoutingRequest{})

	assert.ErrorIs(t, err, domain.ErrUpstreamUnavailable)
}

func TestGeoapify_RouteKeepsGeometry(t *testing.T) {
	url, _ := newTestServer(t, func(_ int32, w nethttp.ResponseWriter, _ *nethttp.Request) {
		writeJSON(w, `{"features":[{
			"properties":{"distance":5230,"distance_units":"meters","time":840},
			"geometry":{"type":"MultiLineString","coordinates":[[[106.9896,-6.2349],[106.9921,-6.238]]]}
		}]}`)
	})

	route, err := newTestGeoapify(url).GetGeoapifyRoute(context.Background(), &dto.GeoapifyRoutingRequest{})

	require.NoError(t, err)
	assert.Equal(t, domain.RouteGeometry{
		Type:        "MultiLineString",
		Coordinates: [][][]float64{{{106.9896, -6.2349}, {106.9921, -6.238}}},
	}, route.Geometry)
}

func TestUserService_GetDonorProfile(t *testing.T) {
	donorID := uuid.New()
	url, _ := newTestServer(t, func(_ int32, w nethttp.ResponseWriter, r *nethttp.Request) {
		if r.Header.Get("Authorization") != "token" || !strings.HasSuffix(r.URL.Path, donorID.String()) {
			w.WriteHeader(nethttp.StatusUnauthorized)
			return
		}
		writeJSON(w, `{"status":"Success","data":{"id":"`+donorID.String()+`","city":"Bekasi"}}`)
	})
	split := strings.LastIndex(url, ":")

	repo := NewUserServiceHttpRepo(config.ServicesConfig{
		UserURL:      url[:split],
		UserPort:     url[split+1:],
		ServiceToken: "token",
	})
	donor, err := repo.GetDonorProfile(context.Background(), donorID)

	require.NoError(t, err)
	assert.Equal(t, donorID, donor.ID)
	assert.Equal(t, "Bekasi", donor.City)
}
