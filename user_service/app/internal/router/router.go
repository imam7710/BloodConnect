package router

import (
	_ "user-service/app/docs"
	"user-service/app/internal/config"
	"user-service/app/internal/handler"
	"user-service/app/internal/middleware"

	echojwt "github.com/labstack/echo-jwt/v5"
	"github.com/labstack/echo/v5"
	echomiddleware "github.com/labstack/echo/v5/middleware"
	echoSwagger "github.com/swaggo/echo-swagger/v2"
)

func Register(e *echo.Echo,
	cfg *config.Config,
	healthHandler *handler.HealthHandler,
	userHandler *handler.UserHandler,
	donorProfileHandler *handler.DonorProfileHandler,
) {
	e.HTTPErrorHandler = middleware.ErrorHandler
	e.IPExtractor = middleware.ClientIP(cfg.TrustedProxies)
	e.Use(echomiddleware.Recover(), middleware.CORS(cfg.CORSAllowedOrigins))

	e.GET("/health", healthHandler.Check)

	// Public
	api := e.Group("/api/v1")
	public := api.Group("")
	public.POST("/users/register", userHandler.Register, middleware.RateLimit(cfg.RegisterPerMinute))
	public.POST("/users/login", userHandler.Login, middleware.RateLimit(cfg.LoginPerMinute))

	// User Only
	private := api.Group("")
	private.Use(echojwt.WithConfig(middleware.JwtConfig(cfg.JWTSecret)), middleware.ParseJwtClaims)
	private.GET("/users/donor-profile", donorProfileHandler.GetProfile)
	private.PUT("/users/donor-profile", donorProfileHandler.UpdateProfile)

	// Service Related
	serviceAuth := api.Group("")
	serviceAuth.Use(middleware.StaticTokenAuth(cfg.ServiceToken))
	serviceAuth.GET("/users/donor-profile/:id", donorProfileHandler.GetByID)
	serviceAuth.GET("/users/donor-profile/search", donorProfileHandler.Search)

	e.GET("/swagger/*", echoSwagger.WrapHandler)
}
