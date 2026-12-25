package config

import (
	"errors"
	"fmt"
	"io/fs"
	"net/url"
	"os"
	"strings"

	"github.com/joho/godotenv"
)

const defaultCORSOrigin = "http://localhost:3000"

type DBConfig struct {
	Host     string
	Port     string
	User     string
	Password string
	Name     string
}

type Config struct {
	DB                 DBConfig
	Services           ServicesConfig
	JWTSecret          []byte
	CORSAllowedOrigins []string
}

// Load reads the configuration from the environment. Values in secret.env are
// used only for variables that the environment does not already set.
func Load() (*Config, error) {
	if err := godotenv.Load("secret.env"); err != nil && !errors.Is(err, fs.ErrNotExist) {
		return nil, fmt.Errorf("read secret.env: %w", err)
	}

	jwtSecret, err := JWTSecret()
	if err != nil {
		return nil, err
	}

	services, err := ServicesSecret()
	if err != nil {
		return nil, err
	}

	origins, err := parseOrigins(os.Getenv("CORS_ALLOWED_ORIGINS"))
	if err != nil {
		return nil, err
	}

	return &Config{
		DB: DBConfig{
			Host:     os.Getenv("DB_HOST"),
			Port:     os.Getenv("DB_PORT"),
			User:     os.Getenv("DB_USER"),
			Password: os.Getenv("DB_PASSWORD"),
			Name:     os.Getenv("DB_NAME"),
		},
		Services:           services,
		JWTSecret:          jwtSecret,
		CORSAllowedOrigins: origins,
	}, nil
}

func parseOrigins(raw string) ([]string, error) {
	var origins []string
	for _, origin := range strings.Split(raw, ",") {
		if origin = strings.TrimSpace(origin); origin != "" {
			origins = append(origins, origin)
		}
	}
	if len(origins) == 0 {
		return []string{defaultCORSOrigin}, nil
	}

	for _, origin := range origins {
		u, err := url.Parse(origin)
		if err != nil || (u.Scheme != "http" && u.Scheme != "https") ||
			u.Host == "" || strings.Contains(u.Host, "*") || origin != u.Scheme+"://"+u.Host {
			return nil, fmt.Errorf("CORS_ALLOWED_ORIGINS: %q is not an origin such as https://example.com", origin)
		}
	}

	return origins, nil
}
