package handler

import (
	"donor-service/app/internal/domain"
	"donor-service/app/internal/helper"
	"errors"

	"github.com/google/uuid"
	"github.com/labstack/echo/v5"
)

type DonationHandler struct {
	donationUsecase domain.DonationUsecase
}

func NewDonationHandler(
	donationUsecase domain.DonationUsecase,
) *DonationHandler {
	return &DonationHandler{
		donationUsecase: donationUsecase,
	}
}

// Create godoc
// @Summary Create donation
// @Description Create a pending donation from an accepted donor match that has none. Accepting an invitation already creates one.
// @Tags Donations
// @Accept json
// @Produce json
// @Security BearerAuth
// @Param request body domain.DonationReq true "Donation data"
// @Success 201 {object} helper.DonationSwaggoResponse "Donation created"
// @Failure 400 {object} dto.ErrorResponse "Bad Request"
// @Failure 401 {object} dto.ErrorResponse "Unauthorized"
// @Failure 404 {object} dto.ErrorResponse "Not Found"
// @Failure 409 {object} dto.ErrorResponse "Conflict"
// @Failure 500 {object} dto.ErrorResponse "Internal Server Error"
// @Router /donations [post]
func (h *DonationHandler) Create(
	c *echo.Context,
) error {

	requesterID, ok := c.Get("user_id").(uuid.UUID)
	if !ok {
		return helper.Unauthorized(
			c,
			"invalid or missing token",
		)
	}

	// role, ok := c.Get("role").(string)
	// if !ok || role != "requester" {
	// 	return helper.Forbidden(
	// 		c,
	// 		"only requester can create donation",
	// 	)
	// }

	var req domain.DonationReq

	if err := c.Bind(&req); err != nil {
		return helper.BadRequest(c, "invalid request body")
	}

	donation, err := h.donationUsecase.Create(
		c.Request().Context(),
		requesterID,
		&req,
	)
	if err != nil {
		switch {
		case errors.Is(err, domain.ErrInvalidDonationInput):
			return helper.BadRequest(c, err.Error())

		case errors.Is(err, domain.ErrBloodReqNotFound):
			return helper.NotFound(c, err.Error())

		case errors.Is(err, domain.ErrDonorMatchNotFound):
			return helper.NotFound(c, err.Error())

		case errors.Is(err, domain.ErrDonorMatchNotAccepted),
			errors.Is(err, domain.ErrBloodReqCancelled):
			return helper.BadRequest(c, err.Error())

		case errors.Is(err, domain.ErrDonationExists):
			return helper.Conflict(c, err.Error())

		default:
			return err
		}
	}

	return helper.Created(c, donation)
}

// Completed godoc
// @Summary Complete donation
// @Description Complete a pending donation and confirm it by the requester
// @Tags Donations
// @Produce json
// @Security BearerAuth
// @Param id path string true "Donation ID"
// @Success 200 {object} helper.DonationSwaggoResponse "Donation completed"
// @Failure 400 {object} dto.ErrorResponse "Bad Request"
// @Failure 401 {object} dto.ErrorResponse "Unauthorized"
// @Failure 404 {object} dto.ErrorResponse "Not Found"
// @Failure 422 {object} dto.ErrorResponse "Unprocessable Content"
// @Failure 500 {object} dto.ErrorResponse "Internal Server Error"
// @Router /donations/{id}/complete [patch]
func (h *DonationHandler) Completed(
	c *echo.Context,
) error {

	requesterID, ok := c.Get("user_id").(uuid.UUID)
	if !ok {
		return helper.Unauthorized(
			c,
			"invalid or missing token",
		)
	}

	// role, ok := c.Get("role").(string)
	// if !ok || role != "requester" {
	// 	return helper.Forbidden(
	// 		c,
	// 		"only requester can complete donation",
	// 	)
	// }

	donationID, err := uuid.Parse(c.Param("id"))
	if err != nil {
		return helper.Unprocessable(
			c,
			"invalid donation id",
		)
	}

	donation, err := h.donationUsecase.Completed(
		c.Request().Context(),
		requesterID,
		donationID,
	)
	if err != nil {
		switch {
		case errors.Is(err, domain.ErrDonationNotFound):
			return helper.NotFound(c, err.Error())

		case errors.Is(err, domain.ErrBloodReqNotFound):
			return helper.NotFound(c, err.Error())

		case errors.Is(err, domain.ErrInvalidDonationStatus),
			errors.Is(err, domain.ErrBloodReqCancelled):
			return helper.BadRequest(c, err.Error())

		default:
			return err
		}
	}

	return helper.Success(
		c,
		200,
		"Donation completed",
		donation,
	)
}

// FindAll godoc
// @Summary Get donations
// @Description Get donations from blood requests owned by the logged-in requester
// @Tags Donations
// @Produce json
// @Security BearerAuth
// @Success 200 {object} helper.DonationListSwaggoResponse "Donation list"
// @Failure 401 {object} dto.ErrorResponse "Unauthorized"
// @Failure 500 {object} dto.ErrorResponse "Internal Server Error"
// @Router /donations [get]
func (h *DonationHandler) FindAll(
	c *echo.Context,
) error {

	requesterID, ok := c.Get("user_id").(uuid.UUID)
	if !ok {
		return helper.Unauthorized(
			c,
			"invalid or missing token",
		)
	}

	donations, err := h.donationUsecase.FindAll(
		c.Request().Context(),
		requesterID,
	)
	if err != nil {
		return err
	}

	return helper.Success(
		c,
		200,
		"Success",
		donations,
	)
}
