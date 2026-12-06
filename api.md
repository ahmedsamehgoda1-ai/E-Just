# API Contract v1

**Base URL:** `http://localhost:8085/api`
**Format:** JSON in, JSON out. Dates are ISO 8601 (e.g. `2026-11-14T10:30:00`).
**Auth:** after login, send `Authorization: Bearer <token>` on every request marked "Yes" in the Auth column.

## Endpoints

| Method | URL | Auth | Request body | Success response | Errors |
|---|---|---|---|---|---|
| POST | `/auth/register` | No | `{ "email", "password" }` | `201` `{ "id", "email" }` | `400` invalid input, `409` email exists |
| POST | `/auth/login` | No | `{ "email", "password" }` | `200` `{ "token", "email" }` | `400` invalid input, `401` wrong credentials |
| POST | `/auth/logout` | Yes | none | `204` no content, the token stops working | `401` |
| GET | `/me` | Yes | none | `200` `{ "id", "email" }` | `401` |
| GET | `/simulations` | No | none | `200` list of `{ "code", "name", "category", "description", "formula" }` | none |
| POST | `/history` | Yes | `{ "simulationCode", "parameters": { ... } }` | `201` `{ "id", "simulationCode", "parameters", "viewedAt" }` | `400` bad input or unknown code, `401` |
| GET | `/history?limit=10` | Yes | none | `200` list of history entries, newest first (`limit` optional, default 10, must be at least 1) | `400` bad limit, `401` |
| GET | `/history/last` | Yes | none | `200` one history entry (the newest) | `401`, `404` no history yet |
| PUT | `/history/{id}` | Yes | `{ "parameters": { ... } }` | `200` the updated history entry | `400` bad input, `401`, `404` not found |
| DELETE | `/history/{id}` | Yes | none | `204` no content | `401`, `404` not found |
| GET | `/favorites` | Yes | none | `200` list of `{ "simulationCode", "addedAt" }`, newest first | `401` |
| PUT | `/favorites/{code}` | Yes | none | `200` the favourite. Adding it again changes nothing | `400` unknown code, `401` |
| DELETE | `/favorites/{code}` | Yes | none | `204` no content | `401`, `404` not a favourite |

History entries and favourites always belong to the logged-in user. Another user's entry gives `404`, the same as an entry that does not exist.

## Examples

### POST `/auth/register`
```json
{ "email": "ahmed@example.com", "password": "mypassword123" }
```
The password must be at least 6 characters.

### POST `/auth/login` response
```json
{ "token": "3f2b8c1e-5d4a-4e7b-9c1d-0a6e2f8b7d41", "email": "ahmed@example.com" }
```

### GET `/simulations` response (first item shown)
```json
[
  {
    "code": "HOOKE",
    "name": "Hooke's Law",
    "category": "Mechanics",
    "description": "Force exerted by a spring is proportional to its extension.",
    "formula": "F = -kx"
  }
]
```

### POST `/history`
Request:
```json
{ "simulationCode": "HOOKE", "parameters": { "k": 20, "displacement": 100 } }
```
Response:
```json
{
  "id": 15,
  "simulationCode": "HOOKE",
  "parameters": { "k": 20, "displacement": 100 },
  "viewedAt": "2026-11-14T10:30:00"
}
```

### PUT `/history/15`
Request (only the parameters change):
```json
{ "parameters": { "k": 35, "displacement": 150 } }
```
Response: the full updated entry, in the same format as the POST response.

## Error format (same everywhere)

```json
{ "status": 409, "error": "Conflict", "message": "Email already registered" }
```

| Code | Meaning |
|---|---|
| 400 | Bad or missing input |
| 401 | Not logged in, or bad token |
| 404 | Not found |
| 409 | Duplicate (email already registered) |

## Agreed rules

| Topic | Rule |
|---|---|
| Token | A random string kept in the backend's memory. It is removed at logout. It never expires on its own, but it is lost when the backend restarts. After a restart the user has to log in again |
| User identity | Always comes from the token. The frontend never sends a user ID |
| `simulationCode` | Uppercase and fixed: `HOOKE`, `PENDULUM`, `PROJECTILE`, `OHM`, `STRESS_STRAIN`, `WAVES`. Anything else gives `400`. A new experiment needs a row added to `schema.sql` and to this file |
| `parameters` | Plain JSON object with numbers only. Each simulation owner defines the keys (see below) |
| Dates | ISO 8601 |
| CORS | Backend allows `http://localhost:5173` |
| History saving | One history entry per visit to a simulation. The first save is a `POST` about 1 second after the page opens. Later slider changes `PUT` the same entry, again after 1 second without changes. Not on every movement |
| Changes to this file | Via pull request, and tell the group first |

## Parameter keys per simulation (owners fill in)

| Code | Parameters | Owner |
|---|---|---|
| HOOKE | `k`, `displacement` | |
| PENDULUM | `length`, `g` | |
| PROJECTILE | `v0`, `angle` | |
| OHM | `V`, `R` | |
| STRESS_STRAIN | `E`, `strain` | |
| WAVES | `f1`, `f2`, `A1`, `A2` | |

## Frontend history saving

| Item | Rule |
|---|---|
| Hook | `useSaveHistory(simulationCode, parameters)` in `frontend/src/useSaveHistory.js` |
| Who calls it | Each simulation component calls the hook itself, with its own code and current slider values |
| Logged out | The hook does nothing. Nothing is saved without a token |
| Failures | A failed save is ignored. The simulation keeps working |
| History page | Loads the logged-in user's entries with `GET /history?limit=50` and shows them newest first |
