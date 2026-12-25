package middleware

import (
	"net"
	"time"
	"user-service/app/internal/helper"

	"github.com/labstack/echo/v5"
	echomiddleware "github.com/labstack/echo/v5/middleware"
)

// RateLimit allows perMinute requests per client IP. Counters live in memory,
// so each running instance and each call to RateLimit counts separately.
func RateLimit(perMinute int) echo.MiddlewareFunc {
	return echomiddleware.RateLimiterWithConfig(echomiddleware.RateLimiterConfig{
		Store: echomiddleware.NewRateLimiterMemoryStoreWithConfig(echomiddleware.RateLimiterMemoryStoreConfig{
			Rate:      float64(perMinute) / 60,
			Burst:     perMinute,
			ExpiresIn: 3 * time.Minute,
		}),
		IdentifierExtractor: func(c *echo.Context) (string, error) {
			return c.RealIP(), nil
		},
		DenyHandler: func(c *echo.Context, identifier string, err error) error {
			return helper.TooManyRequests(c, "too many attempts, try again later")
		},
	})
}

// ClientIP reads X-Forwarded-For only when the request comes from a trusted
// proxy. Otherwise a client could avoid the rate limit by forging the header.
func ClientIP(trustedProxies []*net.IPNet) echo.IPExtractor {
	if len(trustedProxies) == 0 {
		return echo.ExtractIPDirect()
	}

	options := []echo.TrustOption{
		echo.TrustLoopback(false),
		echo.TrustLinkLocal(false),
		echo.TrustPrivateNet(false),
	}
	for _, proxy := range trustedProxies {
		options = append(options, echo.TrustIPRange(proxy))
	}

	return echo.ExtractIPFromXFFHeader(options...)
}
