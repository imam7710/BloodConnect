package middleware

import (
	"net/http"
	"strings"
	"user-service/app/internal/helper"

	"github.com/labstack/echo/v5"
)

// ErrorHandler sends every error that no handler answered, such as an unknown
// route or a panic, in the standard error format.
func ErrorHandler(c *echo.Context, err error) {
	if res, _ := echo.UnwrapResponse(c.Response()); res != nil && res.Committed {
		return
	}

	status := echo.StatusCode(err)
	if status == 0 {
		status = http.StatusInternalServerError
	}

	if status >= http.StatusInternalServerError {
		c.Logger().Error("request failed", "method", c.Request().Method, "path", c.Request().URL.Path, "error", err)
	}

	var sendErr error
	if c.Request().Method == http.MethodHead {
		sendErr = c.NoContent(status)
	} else {
		message := http.StatusText(status)
		code := strings.ToUpper(strings.ReplaceAll(message, " ", "_"))
		sendErr = helper.Error(c, status, code, message, nil)
	}
	if sendErr != nil {
		c.Logger().Error("failed to send error response", "error", sendErr)
	}
}
