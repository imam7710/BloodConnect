package config

import (
	"errors"
	"os"
)

func JWTSecret() ([]byte, error) {
	secret := os.Getenv("JWT_SECRET")
	if secret == "" {
		return nil, errors.New("JWT_SECRET is not configured")
	}

	return []byte(secret), nil
}
