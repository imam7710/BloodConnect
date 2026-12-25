package middleware

import (
	"donor-service/app/internal/domain"
	"donor-service/app/internal/helper"
	"errors"
	"net/http"
	"strings"

	"github.com/labstack/echo/v5"
)

// ErrorHandler sends every error that no handler answered, such as an unknown
// route, a failed external service or a panic, in the standard error format.
func ErrorHandler(c *echo.Context, err error) {
	if res, _ := echo.UnwrapResponse(c.Response()); res != nil && res.Committed {
		return
	}

	status := echo.StatusCode(err)
	message := ""
	switch {
	case errors.Is(err, domain.ErrUpstreamTimeout):
		status, message = http.StatusGatewayTimeout, domain.ErrUpstreamTimeout.Error()
	case errors.Is(err, domain.ErrUpstreamUnavailable):
		status, message = http.StatusBadGateway, domain.ErrUpstreamUnavailable.Error()
	case status == 0:
		status = http.StatusInternalServerError
	}

	if status >= http.StatusInternalServerError {
		c.Logger().Error("request failed", "method", c.Request().Method, "path", c.Request().URL.Path, "error", err)
	}

	var sendErr error
	if c.Request().Method == http.MethodHead {
		sendErr = c.NoContent(status)
	} else {
		statusText := http.StatusText(status)
		if message == "" {
			message = statusText
		}
		code := strings.ToUpper(strings.ReplaceAll(statusText, " ", "_"))
		sendErr = helper.Error(c, status, code, message, nil)
	}
	if sendErr != nil {
		c.Logger().Error("failed to send error response", "error", sendErr)
	}
}
