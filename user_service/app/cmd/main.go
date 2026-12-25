package main

import (
	"log"
	"user-service/app/internal/config"
	"user-service/app/internal/entity"
	"user-service/app/internal/handler"
	"user-service/app/internal/repository"
	"user-service/app/internal/router"
	"user-service/app/internal/usecase"

	"github.com/labstack/echo/v5"
)

// @title Restful Blood Donation User Service API
// @version 1.0
// @description A RESTful API using Golang Echo and PostgreSQL for a User Service API.
// @BasePath /api/v1
// @securityDefinitions.apikey BearerAuth
// @in header
// @name Authorization
// @description User token from /users/login, sent as "Bearer <token>".
// @securityDefinitions.apikey ServiceToken
// @in header
// @name Authorization
// @description SERVICE_TOKEN value without a prefix, for service-to-service calls.

func main() {
	cfg, err := config.Load()
	if err != nil {
		log.Fatal("invalid configuration: ", err)
	}

	db, err := config.InitDB(cfg.DB)
	if err != nil {
		log.Fatal(err)
	}

	if err := db.AutoMigrate(
		&entity.User{},
		&entity.DonorProfile{},
	); err != nil {
		log.Fatal("failed to migrate database:", err)
	}

	healthRepository := repository.NewHealthRepository(db)
	healthUsecase := usecase.NewHealthUsecase(healthRepository)
	healthHandler := handler.NewHealthHandler(healthUsecase)

	userRepository := repository.NewUserRepository(db)
	userUsecase := usecase.NewUserUsecase(userRepository)
	userHandler := handler.NewUserHandler(userUsecase)

	donorProfileRepository := repository.NewDonorProfileRepository(db)
	donorProfileUsecase := usecase.NewDonorProfileUsecase(donorProfileRepository)
	donorProfileHandler := handler.NewDonorProfileHandler(donorProfileUsecase)

	e := echo.New()

	router.Register(e,
		cfg,
		healthHandler,
		userHandler,
		donorProfileHandler,
	)
	if err := e.Start(":1323"); err != nil {
		e.Logger.Error("failed to start server", "error", err)
	}
}
