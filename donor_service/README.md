# Donor Service

REST API for blood requests, donor matching, invitations, donations, and hospital search. It is written in Go with Echo v5, stores data in PostgreSQL through GORM, and calls `user_service` for donor data and Geoapify for hospitals and routes.

## Environment Variables

For a local run, copy `secret.env.example` to `secret.env` and fill it in. Variables set in the environment take precedence over `secret.env`. The service does not start if `JWT_SECRET` or `SERVICE_TOKEN` is empty.

| Variable | Description |
|---|---|
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | PostgreSQL connection. |
| `JWT_SECRET` | Key that signs user tokens. Must match `user_service`. |
| `SERVICE_TOKEN` | Token for calls to `user_service`. Must match `user_service`. |
| `USER_URL`, `USER_PORT` | Address of `user_service`, for example `http://localhost` and `1323`. |
| `GEOAPIFY_API_KEY` | Geoapify API key. |
| `CORS_ALLOWED_ORIGINS` | Comma-separated browser origins allowed to call the API. Default: `http://localhost:3000`. |

## Running Locally

The database needs the `team_2` schema. Tables and indexes are created on start.

```bash
psql -d bloodconnect -c 'CREATE SCHEMA IF NOT EXISTS team_2'
cp secret.env.example secret.env
go run ./app/cmd
```

Start `user_service` first. The service listens on port `1324`. To run everything with Docker Compose, see the README in the repository root.

## Endpoints

All endpoints below start with `/api/v1` and need `Authorization: Bearer <token>`, using the token from `POST /users/login` in `user_service`.

| Method | Path | Description |
|---|---|---|
| POST | `/blood-requests` | Create a blood request and search for donors. |
| GET | `/blood-requests` | List your own blood requests. |
| GET | `/blood-requests/:id` | Get one of your blood requests. |
| PUT | `/blood-requests/:id/cancel` | Cancel a blood request. |
| GET | `/blood-requests/:id/matches` | Search for matching donors and list them. |
| POST | `/blood-requests/:id/invite/:donorId` | Invite a matched donor. |
| GET | `/donor-matches/` | List invitations for the logged-in donor. |
| PATCH | `/donor-matches/:id/accept` | Accept an invitation. Creates a pending donation. |
| PATCH | `/donor-matches/:id/decline` | Decline an invitation. |
| GET | `/donor-matches/:id/route` | Distance, travel time and line of the route from donor to hospital. Only for the invited donor. |
| POST | `/donations` | Create a donation for an accepted match that has none. |
| GET | `/donations` | List donations for your blood requests. |
| PATCH | `/donations/:id/complete` | Confirm a donation. |
| GET | `/hospitals?city=` | Search hospitals in a city. |

`GET /health` (outside `/api/v1`, no token) pings the database. It returns `200` when the database responds and `503` when it does not.

## Behavior

* **Matching job:** Every hour, the service searches for new donors for all pending requests. A run is skipped while the previous one is still going, and a donor is matched to a request at most once.
* **Accepting an invitation:** The match, its distance and its pending donation are saved in one transaction. Accepting fails when the request is cancelled or completed, or when enough donors have accepted. Accepting needs a route from Geoapify, so it changes nothing while Geoapify is down.
* **Route:** `geometry` is a GeoJSON `MultiLineString`, with longitude before latitude.
* **Completing a donation:** The donation and its blood request change in one transaction. The request becomes `completed` once the number of matches with a completed donation reaches `quantity`.
* **External calls:** Each attempt has a 5-second timeout. Network errors and `5xx` responses are retried up to 2 times. If the call still fails, the API returns `502`, or `504` on a timeout. `POST /blood-requests` still succeeds when the donor search fails, and the hourly job searches again.
* **Shutdown:** On `SIGTERM`, the service finishes open requests and stops the running job before it exits.

## Error Format

`details` is `null` when there is nothing to add.

```json
{ "error": { "code": "NOT_FOUND", "message": "blood request not found", "details": null } }
```

## API Documentation

Swagger UI is served at `/swagger/index.html`. Regenerate it after changing the annotations:

```bash
go run github.com/swaggo/swag/cmd/swag@v1.16.2 init -g app/cmd/main.go -o docs --parseInternal
```

## Tests

```bash
go test ./...
```

The repository tests need PostgreSQL and are skipped without it. Point them at a database made for testing, because they add rows and do not remove them:

```bash
TEST_DATABASE_DSN="host=127.0.0.1 port=5432 user=postgres password=secret dbname=donor_test sslmode=disable" go test ./...
```
