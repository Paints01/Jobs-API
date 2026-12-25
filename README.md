# Jobs API

A REST API for tracking job applications, built with Node.js, Express 5, and MongoDB (Mongoose). Users register and log in to receive a JWT, and every job endpoint is protected: a user can only see and manage the jobs they created.

Built while working through John Smilga's (Coding Addict) Node.js projects course, then extended with a documentation page served at the root route (see below).

## Tech Stack

- **Node.js** + **Express 5** — HTTP server and routing. Express 5 forwards rejected promises from async handlers to the error middleware natively, so no `express-async-errors` wrapper is needed.
- **MongoDB** + **Mongoose** — database and schema modelling
- **jsonwebtoken** — signing and verifying auth tokens
- **bcryptjs** — password hashing
- **http-status-codes** — named status codes instead of magic numbers
- **dotenv** — environment configuration

## How Auth Works

1. `POST /api/v1/auth/register` creates the user. Before saving, a Mongoose `pre('save')` hook hashes the password with bcrypt (salt rounds: 10) — the plain password is never stored.
2. The response returns a JWT signed with `JWT_SECRET`, carrying `{ userId, name }` and expiring after `JWT_LIFETIME`.
3. `POST /api/v1/auth/login` looks the user up by email, compares the supplied password against the stored hash with bcrypt, and returns a fresh token.
4. All `/api/v1/jobs` routes sit behind authentication middleware. It requires an `Authorization: Bearer <token>` header, verifies the token, and attaches `{ userId, name }` to `req.user` for the controllers. Missing or invalid tokens get `401 Authentication invalid`.

## Endpoints

### Auth

| Method | Route | JSON body | Description |
| --- | --- | --- | --- |
| POST | `/api/v1/auth/register` | `name`, `email`, `password` | Create an account, returns `201` with `{ user: { name }, token }` |
| POST | `/api/v1/auth/login` | `email`, `password` | Log in, returns `{ user: { name }, token }` |

### Jobs (Bearer token required)

| Method | Route | JSON body | Description |
| --- | --- | --- | --- |
| GET | `/api/v1/jobs` | — | List the authenticated user's jobs, oldest first. Returns `{ jobs, count }` |
| POST | `/api/v1/jobs` | `company`, `position`, optional `status` | Create a job owned by the authenticated user. Returns `201` |
| GET | `/api/v1/jobs/:id` | — | Get one of the user's jobs by id |
| PATCH | `/api/v1/jobs/:id` | fields to update | Update a job. Empty `company`/`position` are rejected |
| DELETE | `/api/v1/jobs/:id` | — | Delete a job. Returns `200` with an empty body |

Example:

```bash
# Register
curl -X POST http://localhost:3000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Steve","email":"steve@example.com","password":"secret123"}'

# Create a job (use the token from the register/login response)
curl -X POST http://localhost:3000/api/v1/jobs \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{"company":"Netflix","position":"Back-end Developer","status":"pending"}'

# List your jobs
curl http://localhost:3000/api/v1/jobs \
  -H "Authorization: Bearer <token>"
```

### Documentation page

`GET /` serves a small HTML API reference page listing the endpoints above. This page was added on top of the course project so the API explains itself to anyone who opens the base URL in a browser. A `GET` request to `/api/v1/auth/login` likewise returns `405` with a message explaining that login requires a POST with a JSON body.

## Data Models

### User

| Field | Type | Rules |
| --- | --- | --- |
| `name` | String | Required, 3–50 characters |
| `email` | String | Required, unique, must match an email pattern |
| `password` | String | Required, minimum 6 characters, stored bcrypt-hashed |

### Job

| Field | Type | Rules |
| --- | --- | --- |
| `company` | String | Max 50 characters |
| `position` | String | Max 100 characters |
| `status` | String | One of `pending`, `interview`, `declined`. Defaults to `pending` |
| `createdBy` | ObjectId | Reference to the owning `User`. Set from the JWT when the job is created |
| `createdAt` / `updatedAt` | Date | Managed automatically via Mongoose timestamps |

## Error Handling

Errors are thrown as typed classes (`BadRequestError` 400, `UnauthenticatedError` 401, `NotFoundError` 404) extending a shared `CustomAPIError`, and one central error-handling middleware turns them into JSON: `{ "msg": "..." }`. It also translates common Mongoose failures into clean client errors:

- **Validation errors** → `400` with the schema messages joined together
- **Duplicate key** (e.g. registering an existing email) → `400` naming the duplicated field
- **Cast errors** (malformed id) → `404` with the offending id

Unknown routes return `404 Route does not exist`.

## Getting Started

### Prerequisites

- Node.js
- A MongoDB database (local or MongoDB Atlas)

### Setup

```bash
git clone https://github.com/Paints01/Jobs-API.git
cd Jobs-API
npm install
```

Create a `.env` file in the project root:

```env
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_long_random_secret
JWT_LIFETIME=30d
PORT=3000
```

Start the server:

```bash
npm start
```

Then open `http://localhost:3000` for the documentation page, or use an API client such as Postman to call the endpoints.

## Project Structure

```text
.
├── app.js                       # Express app, middleware order, route mounting, docs page, startup
├── controllers/
│   ├── auth.js                  # Register and login
│   └── jobs.js                  # Job CRUD, scoped to the authenticated user
├── db/
│   └── connect.js               # Mongoose connection
├── errors/                      # Typed error classes (400 / 401 / 404)
├── middleware/
│   ├── authentication.js        # Bearer-token verification, attaches req.user
│   ├── error-handler.js         # Central error → JSON translation
│   └── not-found.js             # 404 for unknown routes
├── models/
│   ├── User.js                  # User schema, password hashing, JWT methods
│   └── Job.js                   # Job schema
└── routes/
    ├── auth.js                  # /api/v1/auth routes
    └── jobs.js                  # /api/v1/jobs routes
```

## Notes and Next Steps

- Security middleware (`helmet`, `cors`, `express-rate-limit`, `xss-clean`) is installed but currently commented out in `app.js`: the Express 4-era sanitizers break on Express 5, where `req.query` is getter-only. Re-enabling them with Express 5-compatible replacements is the next hardening step before any public deployment.
- Planned: deploy behind a public URL (Render/Heroku + MongoDB Atlas) so the documentation page and endpoints can be tried live.