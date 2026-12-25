package handler

import (
	"errors"
	"strings"
	"user-service/app/internal/domain"
	"user-service/app/internal/dto"
	"user-service/app/internal/helper"

	"github.com/google/uuid"

	"github.com/labstack/echo/v5"
)

type DonorProfileHandler struct {
	donorUsecase domain.DonorProfileUsecase
}

func NewDonorProfileHandler(donorUsecase domain.DonorProfileUsecase) *DonorProfileHandler {
	return &DonorProfileHandler{
		donorUsecase: donorUsecase,
	}
}

func profileError(c *echo.Context, err error) error {
	if errors.Is(err, domain.ErrProfileNotFound) {
		return helper.NotFound(c, "donor profile not found")
	}

	return err
}

// @Summary   	 Get a user's donor profile
// @Tags         DonorProfile
// @Accept       json
// @Produce      json
// @Success      200      {object}  dto.SuccessResponse{data=dto.DonorProfileResponse}
// @Failure      401      {object}  dto.ErrorResponse
// @Failure      404      {object}  dto.ErrorResponse
// @Failure      500      {object}  dto.ErrorResponse
// @Security     BearerAuth
// @Router       /users/donor-profile [get]
func (h *DonorProfileHandler) GetProfile(c *echo.Context) error {
	userID, ok := c.Get("user_id").(uuid.UUID)
	if !ok {
		return helper.Unauthorized(c, "invalid or missing token")
	}

	profile, err := h.donorUsecase.GetProfile(userID)
	if err != nil {
		return profileError(c, err)
	}
	return helper.Success(c, 200, "Success", profile)
}

// @Summary   	 Update a user's donor profile
// @Tags         DonorProfile
// @Accept       json
// @Produce      json
// @Param        request  body      dto.UpdateProfileRequest  true  "User Donor Profile Details"
// @Success      200      {object}  dto.SuccessResponse{data=dto.DonorProfileResponse}
// @Failure      400      {object}  dto.ErrorResponse
// @Failure      401      {object}  dto.ErrorResponse
// @Failure      404      {object}  dto.ErrorResponse
// @Failure      500      {object}  dto.ErrorResponse
// @Security     BearerAuth
// @Router       /users/donor-profile [put]
func (h *DonorProfileHandler) UpdateProfile(c *echo.Context) error {
	userID, ok := c.Get("user_id").(uuid.UUID)
	if !ok {
		return helper.Unauthorized(c, "invalid or missing token")
	}

	var req dto.UpdateProfileRequest

	if err := c.Bind(&req); err != nil {
		return helper.BadRequest(c, "invalid request body")
	}

	profile, err := h.donorUsecase.Update(userID, &req)
	if err != nil {
		return profileError(c, err)
	}

	return helper.Success(c, 200, "Updated", profile)
}

// @Summary   	 Get donor profiles based on city and blood type
// @Tags         Service
// @Accept       json
// @Produce      json
// @Param 			 blood_type query 		string	 false	 "Blood Type"
// @Param 			 city       query 		string 	 false 	 "City name"
// @Success      200      	{object}  dto.SuccessResponse{data=[]dto.DonorProfileResponse}
// @Failure      401      	{object}  dto.ErrorResponse
// @Failure      500      	{object}  dto.ErrorResponse
// @Security     ServiceToken
// @Router       /users/donor-profile/search [get]
func (h *DonorProfileHandler) Search(c *echo.Context) error {
	req := dto.SearchProfileRequest{
		BloodType: c.QueryParam("blood_type"),
		City:      c.QueryParam("city"),
	}

	if strings.HasSuffix(req.BloodType, " ") {
		req.BloodType = strings.TrimSpace(req.BloodType) + "+"
	}

	profiles, err := h.donorUsecase.Search(&req)
	if err != nil {
		return err
	}

	return helper.Success(c, 200, "Success", profiles)
}

// @Summary   	 Get donor profile by ID
// @Tags         Service
// @Accept       json
// @Produce      json
// @Param        id       path      string true "Donor Profile ID" format(uuid)
// @Success      200      {object}  dto.SuccessResponse{data=dto.DonorProfileResponse}
// @Failure      400      {object}  dto.ErrorResponse
// @Failure      401      {object}  dto.ErrorResponse
// @Failure      404      {object}  dto.ErrorResponse
// @Failure      500      {object}  dto.ErrorResponse
// @Security     ServiceToken
// @Router       /users/donor-profile/{id} [get]
func (h *DonorProfileHandler) GetByID(c *echo.Context) error {
	donorID, err := uuid.Parse(c.Param("id"))
	if err != nil {
		return helper.BadRequest(c, "invalid donor profile id")
	}

	profile, err := h.donorUsecase.GetByID(donorID)
	if err != nil {
		return profileError(c, err)
	}

	return helper.Success(c, 200, "Success", profile)
}
