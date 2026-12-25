# User Service

The User Service is a RESTful API built with Go and the Echo framework, serving as the user management and authentication backend for a blood donation platform. It utilizes PostgreSQL for data persistence through GORM.

## Features

* **User Authentication:** Supports user registration and login. Passwords are encrypted using bcrypt, and authentication sessions are managed via JWT tokens.
* **Donor Profile Management:** Automatically generates a linked donor profile upon user registration. Users can securely view and update their profiles with information such as blood type, city, geographic coordinates, and availability status.
* **Service Integration:** Exposes dedicated, service-to-service endpoints protected by a static `SERVICE_TOKEN`. This allows other microservices to search for eligible donors by blood type and city, or retrieve specific donor profiles by their UUID.

## Tech Stack

* **Language:** Go (1.26.4).
* **Web Framework:** Echo v5.
* **Database & ORM:** PostgreSQL managed via GORM.
* **API Documentation:** Swaggo (Swagger UI).
* **Containerization:** Docker.

## Environment Variables

To configure the application locally, create a `secret.env` file in the root directory based on the provided `secret.env.example`. The application requires the following variables:

* `DB_HOST`: The database host address.
* `DB_PORT`: The database port.
* `DB_USER`: The database username.
* `DB_PASSWORD`: The database password.
* `DB_NAME`: The database name.
* `JWT_SECRET`: The secret key used for signing and validating JWT bearer tokens.
* `SERVICE_TOKEN`: The authorization token used for internal service-to-service communication.
* `CORS_ALLOWED_ORIGINS`: Comma-separated browser origins allowed to call the API. Default: `http://localhost:3000`.
* `TRUSTED_PROXIES`: Comma-separated IP addresses or CIDR ranges whose `X-Forwarded-For` header is trusted. Leave it empty when no proxy is in front of the service.
* `RATE_LIMIT_LOGIN_PER_MINUTE`: Login attempts allowed per IP per minute. Default: `10`.
* `RATE_LIMIT_REGISTER_PER_MINUTE`: Registrations allowed per IP per minute. Default: `5`.

Variables set in the environment take precedence over `secret.env`. The service does not start if `JWT_SECRET` or `SERVICE_TOKEN` is empty.

All login traffic that arrives through the Next.js server shares that server's IP address, so list the server in `TRUSTED_PROXIES` and have it forward the client's IP. Otherwise all users share one rate limit. Rate limit counters are kept in memory, per running instance.

## Health Check

`GET /health` (outside `/api/v1`) pings the database. It returns `200` when the database responds and `503` when it does not.

## Error Format

Every error response has this shape. `details` is `null` when there is nothing to add.

```json
{ "error": { "code": "NOT_FOUND", "message": "donor profile not found", "details": null } }
```

## API Documentation

Swagger UI is served at `/swagger/index.html`. Regenerate it after changing the annotations:

```bash
go run github.com/swaggo/swag/cmd/swag@v1.16.2 init -g app/cmd/main.go -o app/docs --parseInternal
```

## Running the Application

### Using Docker

The project includes a multi-stage `Dockerfile` that builds a lightweight Alpine Linux container. `secret.env` is not copied into the image, so pass it when the container starts.

```bash
docker build -t user_service .
docker run -p 1323:1323 --env-file secret.env user_service
```
