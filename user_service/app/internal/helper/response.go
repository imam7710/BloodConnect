package helper

import (
	"user-service/app/internal/dto"

	"github.com/labstack/echo/v5"
)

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

func NotFound(c *echo.Context, msg string) error {
	return Error(c, 404, "NOT_FOUND", msg, nil)
}

func Conflict(c *echo.Context, msg string) error {
	return Error(c, 409, "CONFLICT", msg, nil)
}

func TooManyRequests(c *echo.Context, msg string) error {
	return Error(c, 429, "TOO_MANY_REQUESTS", msg, nil)
}

func ServiceUnavailable(c *echo.Context, msg string) error {
	return Error(c, 503, "SERVICE_UNAVAILABLE", msg, nil)
}
