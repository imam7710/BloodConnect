package config

import (
	"errors"
	"fmt"
	"io/fs"
	"net"
	"net/url"
	"os"
	"strconv"
	"strings"

	"github.com/joho/godotenv"
)

const (
	defaultCORSOrigin        = "http://localhost:3000"
	defaultLoginPerMinute    = 10
	defaultRegisterPerMinute = 5
)

type DBConfig struct {
	Host     string
	Port     string
	User     string
	Password string
	Name     string
}

type Config struct {
	DB                 DBConfig
	JWTSecret          []byte
	ServiceToken       string
	CORSAllowedOrigins []string
	TrustedProxies     []*net.IPNet
	LoginPerMinute     int
	RegisterPerMinute  int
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

	serviceToken := os.Getenv("SERVICE_TOKEN")
	if serviceToken == "" {
		return nil, errors.New("SERVICE_TOKEN is not configured")
	}

	origins, err := parseOrigins(os.Getenv("CORS_ALLOWED_ORIGINS"))
	if err != nil {
		return nil, err
	}

	proxies, err := parseTrustedProxies(os.Getenv("TRUSTED_PROXIES"))
	if err != nil {
		return nil, err
	}

	loginPerMinute, err := positiveInt("RATE_LIMIT_LOGIN_PER_MINUTE", defaultLoginPerMinute)
	if err != nil {
		return nil, err
	}

	registerPerMinute, err := positiveInt("RATE_LIMIT_REGISTER_PER_MINUTE", defaultRegisterPerMinute)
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
		JWTSecret:          jwtSecret,
		ServiceToken:       serviceToken,
		CORSAllowedOrigins: origins,
		TrustedProxies:     proxies,
		LoginPerMinute:     loginPerMinute,
		RegisterPerMinute:  registerPerMinute,
	}, nil
}

func parseOrigins(raw string) ([]string, error) {
	origins := splitList(raw)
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

func parseTrustedProxies(raw string) ([]*net.IPNet, error) {
	var proxies []*net.IPNet

	for _, entry := range splitList(raw) {
		cidr := entry
		if ip := net.ParseIP(entry); ip != nil {
			if ip.To4() != nil {
				cidr = ip.String() + "/32"
			} else {
				cidr = ip.String() + "/128"
			}
		}

		_, ipNet, err := net.ParseCIDR(cidr)
		if err != nil {
			return nil, fmt.Errorf("TRUSTED_PROXIES: %q is not an IP address or CIDR range", entry)
		}
		proxies = append(proxies, ipNet)
	}

	return proxies, nil
}

func positiveInt(key string, fallback int) (int, error) {
	raw := strings.TrimSpace(os.Getenv(key))
	if raw == "" {
		return fallback, nil
	}

	value, err := strconv.Atoi(raw)
	if err != nil || value < 1 {
		return 0, fmt.Errorf("%s must be a positive integer, got %q", key, raw)
	}

	return value, nil
}

func splitList(raw string) []string {
	var items []string
	for _, item := range strings.Split(raw, ",") {
		if item = strings.TrimSpace(item); item != "" {
			items = append(items, item)
		}
	}

	return items
}
