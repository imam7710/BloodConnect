package handler

import (
	"donor-service/app/internal/domain"
	"donor-service/app/internal/dto"
	"donor-service/app/internal/helper"

	"github.com/labstack/echo/v5"
)

type HealthHandler struct {
	healthUsecase domain.HealthUsecase
}

func NewHealthHandler(healthUsecase domain.HealthUsecase) *HealthHandler {
	return &HealthHandler{
		healthUsecase: healthUsecase,
	}
}

// Check has no Swagger annotations because it is served outside the /api/v1 base path.
func (h *HealthHandler) Check(c *echo.Context) error {
	if err := h.healthUsecase.Check(c.Request().Context()); err != nil {
		c.Logger().Error("health check failed", "error", err)
		return helper.ServiceUnavailable(c, "database is unreachable")
	}

	return helper.Success(c, 200, "Healthy", dto.HealthResponse{Database: "up"})
}
