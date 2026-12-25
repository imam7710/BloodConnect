package helper

import (
	"donor-service/app/internal/domain"
	"donor-service/app/internal/dto"
	"donor-service/app/internal/entity"

	"github.com/labstack/echo/v5"
)

type DonorMatchSwaggoResponse struct {
	Status  string            `json:"status"`
	Message string            `json:"message,omitempty"`
	Data    entity.DonorMatch `json:"data"`
}

type DonorMatchListSwaggoResponse struct {
	Status  string              `json:"status"`
	Message string              `json:"message,omitempty"`
	Data    []entity.DonorMatch `json:"data"`
}

type BloodRequestSwaggoResponse struct {
	Status  string              `json:"status"`
	Message string              `json:"message,omitempty"`
	Data    entity.BloodRequest `json:"data"`
}

type BloodRequestListSwaggoResponse struct {
	Status  string                `json:"status"`
	Message string                `json:"message,omitempty"`
	Data    []entity.BloodRequest `json:"data"`
}

type DonationSwaggoResponse struct {
	Status  string          `json:"status"`
	Message string          `json:"message,omitempty"`
	Data    entity.Donation `json:"data"`
}

type GeoapifyHospitalListSwaggoResponse struct {
	Status  string                    `json:"status"`
	Message string                    `json:"message,omitempty"`
	Data    []domain.GeoapifyHospital `json:"data"`
}

type GeoapifyRouteSwaggoResponse struct {
	Status  string               `json:"status"`
	Message string               `json:"message,omitempty"`
	Data    domain.GeoapifyRoute `json:"data"`
}

type DonationListSwaggoResponse struct {
	Status  string            `json:"status"`
	Message string            `json:"message,omitempty"`
	Data    []entity.Donation `json:"data"`
}

func Success(c *echo.Context, httpCode int, msg string, data any) error {
	return c.JSON(httpCode, dto.SuccessResponse{
		Status:  "Success",
		Message: msg,
		Data:    data,
	})
}

func Created(c *echo.Context, data any) error {
	return Success(c, 201, "Created", data)
}

func Error(c *echo.Context, httpCode int, code, msg string, details any) error {
	return c.JSON(httpCode, dto.ErrorResponse{
		Error: dto.ErrorBody{
			Code:    code,
			Message: msg,
			Details: details,
		},
	})
}

func BadRequest(c *echo.Context, msg string) error {
	return Error(c, 400, "BAD_REQUEST", msg, nil)
}

func Unauthorized(c *echo.Context, msg string) error {
	return Error(c, 401, "UNAUTHORIZED", msg, nil)
}

func Forbidden(c *echo.Context, msg string) error {
	return Error(c, 403, "FORBIDDEN", msg, nil)
}

func NotFound(c *echo.Context, msg string) error {
	return Error(c, 404, "NOT_FOUND", msg, nil)
}

func Conflict(c *echo.Context, msg string) error {
	return Error(c, 409, "CONFLICT", msg, nil)
}

func Unprocessable(c *echo.Context, msg string) error {
	return Error(c, 422, "UNPROCESSABLE_CONTENT", msg, nil)
}

func ServiceUnavailable(c *echo.Context, msg string) error {
	return Error(c, 503, "SERVICE_UNAVAILABLE", msg, nil)
}
