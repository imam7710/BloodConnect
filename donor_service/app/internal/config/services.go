package config

import (
	"errors"
	"os"
)

type ServicesConfig struct {
	UserPort       string
	UserURL        string
	GeoapifyAPIKey string
	ServiceToken   string
}

func ServicesSecret() (ServicesConfig, error) {
	serviceToken := os.Getenv("SERVICE_TOKEN")
	if serviceToken == "" {
		return ServicesConfig{}, errors.New("SERVICE_TOKEN is not configured")
	}

	return ServicesConfig{
		UserPort:       os.Getenv("USER_PORT"),
		UserURL:        os.Getenv("USER_URL"),
		GeoapifyAPIKey: os.Getenv("GEOAPIFY_API_KEY"),
		ServiceToken:   serviceToken,
	}, nil
}
