package handler

import (
	"donor-service/app/internal/domain"
	"donor-service/app/internal/helper"
	"errors"

	"github.com/google/uuid"
	"github.com/labstack/echo/v5"
)

type GeoapifyHandler struct {
	geoapifyUsecase domain.GeoapifyUsecase
}

func NewGeoapifyHandler(
	geoapifyUsecase domain.GeoapifyUsecase,
) *GeoapifyHandler {
	return &GeoapifyHandler{
		geoapifyUsecase: geoapifyUsecase,
	}
}

// GetGeoapifyHospitals godoc
// @Summary Get hospitals by city
// @Description Get list of hospitals from Geoapify based on city
// @Tags Geoapify
// @Produce json
// @Security BearerAuth
// @Param city query string true "City name" example(Bekasi)
// @Success 200 {object} helper.GeoapifyHospitalListSwaggoResponse "Success"
// @Failure 400 {object} dto.ErrorResponse "Bad Request"
// @Failure 401 {object} dto.ErrorResponse "Unauthorized"
// @Failure 500 {object} dto.ErrorResponse "Internal Server Error"
// @Failure 502 {object} dto.ErrorResponse "Bad Gateway"
// @Failure 504 {object} dto.ErrorResponse "Gateway Timeout"
// @Router /hospitals [get]
func (h *GeoapifyHandler) GetGeoapifyHospitals(
	c *echo.Context,
) error {
	city := c.QueryParam("city")

	if city == "" {
		return helper.BadRequest(
			c,
			"city is required",
		)
	}

	geoapifys, err := h.geoapifyUsecase.GetGeoapifyHospitals(c.Request().Context(), city)
	if err != nil {
		return err
	}

	return helper.Success(
		c,
		200,
		"Success",
		geoapifys,
	)
}

// GetGeoapifyRoute godoc
// @Summary Get route for donor match
// @Description Get the distance, travel time and line of the route from the authenticated donor to the hospital. The geometry is GeoJSON, longitude first.
// @Tags Geoapify
// @Produce json
// @Security BearerAuth
// @Param id path string true "Donor Match ID"
// @Success 200 {object} helper.GeoapifyRouteSwaggoResponse "Success"
// @Failure 401 {object} dto.ErrorResponse "Unauthorized"
// @Failure 403 {object} dto.ErrorResponse "Forbidden"
// @Failure 404 {object} dto.ErrorResponse "Not Found"
// @Failure 422 {object} dto.ErrorResponse "Unprocessable Content"
// @Failure 500 {object} dto.ErrorResponse "Internal Server Error"
// @Failure 502 {object} dto.ErrorResponse "Bad Gateway"
// @Failure 504 {object} dto.ErrorResponse "Gateway Timeout"
// @Router /donor-matches/{id}/route [get]
func (h *GeoapifyHandler) GetGeoapifyRoute(c *echo.Context) error {
	donorID, ok := c.Get("donor_id").(uuid.UUID)
	if !ok {
		return helper.Unauthorized(c, "invalid or missing token")
	}

	donorMatchID, err := uuid.Parse(c.Param("id"))
	if err != nil {
		return helper.Unprocessable(c, "invalid donor match id")
	}

	route, err := h.geoapifyUsecase.GetGeoapifyRoute(c.Request().Context(), donorID, donorMatchID)
	if err != nil {
		if errors.Is(err, domain.ErrDonorMatchNotFound) || errors.Is(err, domain.ErrBloodReqNotFound) {
			return helper.NotFound(c, err.Error())
		}

		if errors.Is(err, domain.ErrForbidden) {
			return helper.Forbidden(c, err.Error())
		}

		return err
	}

	return helper.Success(c, 200, "Success", route)
}
