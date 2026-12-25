package router_test

import (
	"context"
	"encoding/json"
	"errors"
	"net"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"user-service/app/internal/config"
	"user-service/app/internal/domain"
	"user-service/app/internal/dto"
	"user-service/app/internal/handler"
	"user-service/app/internal/router"

	"github.com/google/uuid"
	"github.com/labstack/echo/v5"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

const (
	allowedOrigin = "http://localhost:3000"
	serviceToken  = "service-token"
	remoteAddr    = "192.0.2.1:1234"
)

type stubHealth struct{ err error }

func (s stubHealth) Check(ctx context.Context) error { return s.err }

type stubUsers struct{ err error }

func (s stubUsers) Register(req dto.RegisterRequest) (*dto.UserResponse, error) {
	if s.err != nil {
		return nil, s.err
	}
	return &dto.UserResponse{Email: req.Email}, nil
}

func (s stubUsers) Login(req dto.LoginRequest) (string, error) {
	if s.err != nil {
		return "", s.err
	}
	return "token", nil
}

type stubProfiles struct {
	domain.DonorProfileUsecase
	err error
}

func (s stubProfiles) GetByID(id uuid.UUID) (*dto.DonorProfileResponse, error) {
	if s.err != nil {
		return nil, s.err
	}
	return &dto.DonorProfileResponse{ID: id}, nil
}

func (s stubProfiles) Search(req *dto.SearchProfileRequest) ([]dto.DonorProfileResponse, error) {
	panic("boom")
}

type stubs struct {
	health, users, profiles error
	trustedProxies          []*net.IPNet
}

func newServer(s stubs) *echo.Echo {
	e := echo.New()
	router.Register(e,
		&config.Config{
			JWTSecret:          []byte("secret"),
			ServiceToken:       serviceToken,
			CORSAllowedOrigins: []string{allowedOrigin},
			TrustedProxies:     s.trustedProxies,
			LoginPerMinute:     2,
			RegisterPerMinute:  1,
		},
		handler.NewHealthHandler(stubHealth{s.health}),
		handler.NewUserHandler(stubUsers{s.users}),
		handler.NewDonorProfileHandler(stubProfiles{err: s.profiles}),
	)
	return e
}

func do(e *echo.Echo, method, path, body string, headers map[string]string) *httptest.ResponseRecorder {
	req := httptest.NewRequest(method, path, strings.NewReader(body))
	req.RemoteAddr = remoteAddr
	req.Header.Set("Content-Type", "application/json")
	for key, value := range headers {
		req.Header.Set(key, value)
	}
	rec := httptest.NewRecorder()
	e.ServeHTTP(rec, req)
	return rec
}

func assertError(t *testing.T, rec *httptest.ResponseRecorder, status int, code string) {
	t.Helper()
	assert.Equal(t, status, rec.Code)

	var body map[string]map[string]any
	require.NoError(t, json.Unmarshal(rec.Body.Bytes(), &body), rec.Body.String())
	assert.Len(t, body, 1)
	assert.Equal(t, code, body["error"]["code"])
	assert.NotEmpty(t, body["error"]["message"])
	assert.Contains(t, body["error"], "details")
}

func TestHealth(t *testing.T) {
	rec := do(newServer(stubs{}), http.MethodGet, "/health", "", nil)
	assert.Equal(t, http.StatusOK, rec.Code)
	assert.JSONEq(t, `{"status":"Success","message":"Healthy","data":{"database":"up"}}`, rec.Body.String())

	rec = do(newServer(stubs{health: errors.New("dial tcp 10.0.0.5")}), http.MethodGet, "/health", "", nil)
	assertError(t, rec, http.StatusServiceUnavailable, "SERVICE_UNAVAILABLE")
	assert.NotContains(t, rec.Body.String(), "10.0.0.5")
}

func TestCORS(t *testing.T) {
	e := newServer(stubs{})
	preflight := func(origin string) http.Header {
		return do(e, http.MethodOptions, "/api/v1/users/login", "", map[string]string{
			"Origin":                        origin,
			"Access-Control-Request-Method": http.MethodPost,
		}).Header()
	}

	assert.Equal(t, allowedOrigin, preflight(allowedOrigin).Get("Access-Control-Allow-Origin"))
	assert.Empty(t, preflight("https://evil.example").Get("Access-Control-Allow-Origin"))
}

func TestErrorFormat(t *testing.T) {
	service := map[string]string{"Authorization": serviceToken}
	profilePath := "/api/v1/users/donor-profile/" + uuid.NewString()

	tests := []struct {
		name    string
		stubs   stubs
		method  string
		path    string
		body    string
		headers map[string]string
		status  int
		code    string
	}{
		{"unknown route", stubs{}, http.MethodGet, "/nope", "", nil, 404, "NOT_FOUND"},
		{"wrong method", stubs{}, http.MethodDelete, "/health", "", nil, 405, "METHOD_NOT_ALLOWED"},
		{"malformed body", stubs{}, http.MethodPost, "/api/v1/users/login", "{", nil, 400, "BAD_REQUEST"},
		{"invalid input", stubs{users: domain.ErrInvalidInput}, http.MethodPost, "/api/v1/users/register", "{}", nil, 400, "BAD_REQUEST"},
		{"duplicate email", stubs{users: domain.ErrEmailExists}, http.MethodPost, "/api/v1/users/register", "{}", nil, 409, "CONFLICT"},
		{"wrong credentials", stubs{users: domain.ErrInvalidCredentials}, http.MethodPost, "/api/v1/users/login", "{}", nil, 401, "UNAUTHORIZED"},
		{"database failure", stubs{users: errors.New("secret detail")}, http.MethodPost, "/api/v1/users/login", "{}", nil, 500, "INTERNAL_SERVER_ERROR"},
		{"missing user token", stubs{}, http.MethodGet, "/api/v1/users/donor-profile", "", nil, 401, "UNAUTHORIZED"},
		{"missing service token", stubs{}, http.MethodGet, profilePath, "", nil, 401, "UNAUTHORIZED"},
		{"invalid profile id", stubs{}, http.MethodGet, "/api/v1/users/donor-profile/abc", "", service, 400, "BAD_REQUEST"},
		{"profile not found", stubs{profiles: domain.ErrProfileNotFound}, http.MethodGet, profilePath, "", service, 404, "NOT_FOUND"},
		{"panic", stubs{}, http.MethodGet, "/api/v1/users/donor-profile/search", "", service, 500, "INTERNAL_SERVER_ERROR"},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			rec := do(newServer(tt.stubs), tt.method, tt.path, tt.body, tt.headers)
			assertError(t, rec, tt.status, tt.code)
			assert.NotContains(t, rec.Body.String(), "secret detail")
			assert.NotContains(t, rec.Body.String(), "boom")
		})
	}
}

func login(e *echo.Echo, forwardedFor string) *httptest.ResponseRecorder {
	return do(e, http.MethodPost, "/api/v1/users/login", "{}", map[string]string{"X-Forwarded-For": forwardedFor})
}

func TestRateLimitIgnoresForgedForwardedFor(t *testing.T) {
	e := newServer(stubs{})

	assert.Equal(t, http.StatusOK, login(e, "198.51.100.1").Code)
	assert.Equal(t, http.StatusOK, login(e, "198.51.100.2").Code)
	assertError(t, login(e, "198.51.100.3"), http.StatusTooManyRequests, "TOO_MANY_REQUESTS")

	// Register has its own counter.
	rec := do(e, http.MethodPost, "/api/v1/users/register", "{}", nil)
	assert.Equal(t, http.StatusCreated, rec.Code)
}

func TestRateLimitPerClientBehindTrustedProxy(t *testing.T) {
	_, proxy, err := net.ParseCIDR("192.0.2.1/32")
	require.NoError(t, err)
	e := newServer(stubs{trustedProxies: []*net.IPNet{proxy}})

	assert.Equal(t, http.StatusOK, login(e, "198.51.100.1").Code)
	assert.Equal(t, http.StatusOK, login(e, "198.51.100.1").Code)
	assert.Equal(t, http.StatusTooManyRequests, login(e, "198.51.100.1").Code)
	assert.Equal(t, http.StatusOK, login(e, "198.51.100.2").Code)
}
