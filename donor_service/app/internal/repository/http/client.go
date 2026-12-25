package http

import (
	"context"
	"donor-service/app/internal/domain"
	"errors"
	"fmt"
	"net"
	nethttp "net/http"
	"net/url"
	"time"

	"github.com/go-resty/resty/v2"
)

const (
	attemptTimeout   = 5 * time.Second
	maxRetries       = 2
	retryWaitTime    = 200 * time.Millisecond
	retryMaxWaitTime = 1 * time.Second
)

// newClient returns a client for calling another service. It retries network
// errors and 5xx responses, so use it only for requests that are safe to repeat.
func newClient(baseURL string) *resty.Client {
	return resty.New().
		SetBaseURL(baseURL).
		SetTimeout(attemptTimeout).
		SetRetryCount(maxRetries).
		SetRetryWaitTime(retryWaitTime).
		SetRetryMaxWaitTime(retryMaxWaitTime).
		AddRetryCondition(isTransient).
		SetLogger(silentLogger{})
}

func isTransient(res *resty.Response, err error) bool {
	if err != nil {
		var urlErr *url.Error
		return errors.As(err, &urlErr) && !errors.Is(err, context.Canceled)
	}

	return res.StatusCode() >= nethttp.StatusInternalServerError
}

// checkResponse turns a failed call into a domain error. The request URL is
// left out because its query string can hold an API key.
func checkResponse(service string, res *resty.Response, err error) error {
	if err != nil {
		var urlErr *url.Error
		if errors.As(err, &urlErr) {
			err = urlErr.Err
		}

		var netErr net.Error
		switch {
		case errors.Is(err, context.Canceled):
			return fmt.Errorf("%s: %w", service, err)
		case errors.Is(err, context.DeadlineExceeded), errors.As(err, &netErr) && netErr.Timeout():
			return fmt.Errorf("%s: %w", service, domain.ErrUpstreamTimeout)
		default:
			return fmt.Errorf("%s: %w: %v", service, domain.ErrUpstreamUnavailable, err)
		}
	}

	if !res.IsSuccess() {
		return fmt.Errorf("%s: %w: status %s", service, domain.ErrUpstreamUnavailable, res.Status())
	}

	return nil
}

// silentLogger drops resty's own log lines, which include the full request URL.
type silentLogger struct{}

func (silentLogger) Errorf(string, ...any) {}
func (silentLogger) Warnf(string, ...any)  {}
func (silentLogger) Debugf(string, ...any) {}
