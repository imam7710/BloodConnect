package middleware

import (
	"crypto/subtle"
	"user-service/app/internal/helper"

	"github.com/golang-jwt/jwt/v5"
	echojwt "github.com/labstack/echo-jwt/v5"
	"github.com/labstack/echo/v5"
)

func ParseJwtClaims(next echo.HandlerFunc) echo.HandlerFunc {
	return func(c *echo.Context) error {
		token, err := echo.ContextGet[*jwt.Token](c, "user")
		if err != nil {
			return helper.Unauthorized(c, "Invalid or missing token")
		}

		claims, ok := token.Claims.(*helper.JwtCustomClaims)
		if !ok {
			return helper.Unauthorized(c, "Failed to parse claims")
		}

		c.Set("user_id", claims.UserID)
		c.Set("email", claims.Email)
		c.Set("role", claims.Role)

		return next(c)
	}
}

func JwtConfig(secret []byte) echojwt.Config {
	return echojwt.Config{
		NewClaimsFunc: func(c *echo.Context) jwt.Claims {
			return new(helper.JwtCustomClaims)
		},
		ErrorHandler: func(c *echo.Context, err error) error {
			return helper.Unauthorized(c, "Missing or invalid token")
		},
		SigningKey: secret,
	}
}

func StaticTokenAuth(serviceToken string) echo.MiddlewareFunc {
	return func(next echo.HandlerFunc) echo.HandlerFunc {
		return func(c *echo.Context) error {
			clientToken := c.Request().Header.Get("Authorization")
			if subtle.ConstantTimeCompare([]byte(clientToken), []byte(serviceToken)) != 1 {
				return helper.Unauthorized(c, "invalid or missing service token")
			}

			return next(c)
		}
	}
}
