package domain

import "errors"

// Errors from the services that this service calls: user_service and Geoapify.
var (
	ErrUpstreamUnavailable = errors.New("external service is unavailable")
	ErrUpstreamTimeout     = errors.New("external service did not respond in time")
)
