package handler

import (
	"errors"
	"user-service/app/internal/domain"
	"user-service/app/internal/dto"
	"user-service/app/internal/helper"

	"github.com/labstack/echo/v5"
)

type UserHandler struct {
	userUsecase domain.UserUsecase
}

func NewUserHandler(userUsecase domain.UserUsecase) *UserHandler {
	return &UserHandler{
		userUsecase: userUsecase,
	}
}

// @Summary   	 Creates a new user account
// @Tags         Auth
// @Accept       json
// @Produce      json
// @Param        request  body      dto.RegisterRequest  true  "User Registration Details"
// @Success      201      {object}  dto.SuccessResponse{data=dto.UserResponse}
// @Failure      400      {object}  dto.ErrorResponse
// @Failure      409      {object}  dto.ErrorResponse
// @Failure      429      {object}  dto.ErrorResponse
// @Failure      500      {object}  dto.ErrorResponse
// @Router       /users/register [post]
func (h *UserHandler) Register(c *echo.Context) error {
	var req dto.RegisterRequest

	if err := c.Bind(&req); err != nil {
		return helper.BadRequest(c, "invalid request body")
	}

	user, err := h.userUsecase.Register(req)
	if err != nil {
		if errors.Is(err, domain.ErrInvalidInput) {
			return helper.BadRequest(c, "name, email, phone, and a password of at least 8 characters are required")
		}

		if errors.Is(err, domain.ErrEmailExists) {
			return helper.Conflict(c, "email already registered")
		}

		return err
	}

	return helper.Created(c, user)
}

// @Summary   	 Login into existing account
// @Tags         Auth
// @Accept       json
// @Produce      json
// @Param        request  body      dto.LoginRequest  true  "User Login Details"
// @Success      200      {object}  dto.SuccessResponse{data=dto.LoginResponse}
// @Failure      400      {object}  dto.ErrorResponse
// @Failure      401      {object}  dto.ErrorResponse
// @Failure      429      {object}  dto.ErrorResponse
// @Failure      500      {object}  dto.ErrorResponse
// @Router       /users/login [post]
func (h *UserHandler) Login(c *echo.Context) error {
	var req dto.LoginRequest

	if err := c.Bind(&req); err != nil {
		return helper.BadRequest(c, "invalid request body")
	}

	token, err := h.userUsecase.Login(req)
	if err != nil {
		if errors.Is(err, domain.ErrInvalidCredentials) {
			return helper.Unauthorized(c, "invalid email or password")
		}

		return err
	}

	return helper.Success(c, 200, "Login Success", dto.LoginResponse{Token: token})
}
