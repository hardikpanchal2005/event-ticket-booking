# Event Ticket Booking System

Evently is a full-stack event ticket booking application. Members can find and book upcoming events; administrators can manage event listings and seat availability.

## Features

**Members**
- Register and log in.
- Browse upcoming events and search by name, venue, category, dates, and price.
- Book a chosen number of tickets.
- Review bookings in My Bookings and cancel eligible bookings.

**Administrators**
- Create, update, and delete events.
- Add seats to existing events.

## Tech stack

| Technology | Use in this project |
|---|---|
| FastAPI | Defines the HTTP API, dependencies, and response validation. |
| PostgreSQL | Stores users, events, and bookings in a relational database. |
| SQLAlchemy | Maps database tables and implements database queries and transactions. |
| Alembic | Versions and applies database schema migrations. |
| Pydantic | Validates request data and defines API response schemas. |
| JWT and bcrypt | PyJWT signs bearer access tokens; bcrypt hashes and verifies passwords. |
| pytest | Tests backend routes, services, database rules, and concurrent booking behavior. |
| React with JavaScript | Builds the frontend from function components and hooks. |
| Vite | Runs the frontend development server and builds production assets. |
| Tailwind CSS | Styles responsive layouts using utility classes. |
| Vitest | Runs frontend tests with React Testing Library in jsdom. |

## Architecture

The backend separates HTTP handling (`backend/app/routers/`), business logic (`backend/app/services/`), and SQLAlchemy models (`backend/app/models.py`). Pydantic request/response definitions are in `backend/app/schemas.py`; authentication and role dependencies are in `backend/app/dependencies.py`.

The React application is organized into API clients, context, components, pages, and utilities under `frontend/src/`. The frontend calls the backend at the URL configured by `VITE_API_URL`.

### API endpoints

All routes are under `/api`. Routes marked **member** require authentication; **admin** routes require an administrator.

| Method | Path | Access | Purpose |
|---|---|---|---|
| `GET` | `/api/health` | Public | Health check. |
| `POST` | `/api/auth/register` | Public | Register a member. |
| `POST` | `/api/auth/login` | Public | Log in and receive a bearer token. |
| `GET` | `/api/auth/me` | Member | Return the current user. |
| `GET` | `/api/events` | Member | List upcoming events. |
| `GET` | `/api/events/search` | Member | Search upcoming events using optional combined filters. |
| `POST` | `/api/events` | Admin | Create an event. |
| `PUT` | `/api/events/{event_id}` | Admin | Replace an event. |
| `DELETE` | `/api/events/{event_id}` | Admin | Delete an event with no bookings. |
| `POST` | `/api/events/{event_id}/add-seats` | Admin | Add available seats. |
| `POST` | `/api/events/{event_id}/book` | Member | Book tickets. |
| `GET` | `/api/bookings/me` | Member | List the current user's bookings. |
| `POST` | `/api/bookings/{booking_id}/cancel` | Member | Cancel an owned booking when eligible. |

Event search accepts `name`, `venue`, `category`, `date_from`, `date_to`, `min_price`, and `max_price`.

### Database and booking safety

The database has three application tables: `users`, `events`, and `bookings`. Alembic manages their schema. Ticket prices and booking totals are stored as integer paise.

Booking a ticket uses one conditional database `UPDATE` to decrement seats only when enough are available and the event has not started. The update and booking insert run in a transaction. The concurrency tests send competing requests and verify that seats are not oversold.

## Business rules and test evidence

| Rule | Tests |
|---|---|
| Registration normalizes email, ignores submitted roles, validates credentials, hashes passwords, and rejects duplicate email. | [test_auth.py](backend/tests/test_auth.py) |
| Bearer tokens are validated against the database; missing users and invalid tokens are rejected; admin access is restricted. | [test_auth.py](backend/tests/test_auth.py), [test_dependencies.py](backend/tests/test_dependencies.py) |
| Event codes are unique; event inputs are validated; deletion is blocked when bookings exist. | [test_events_admin.py](backend/tests/test_events_admin.py), [test_models.py](backend/tests/test_models.py) |
| Event lists and searches include upcoming events only, order results by start time, and combine filters. | [test_events_listing.py](backend/tests/test_events_listing.py) |
| Only admins can add seats; the count must be a positive strict integer. | [test_add_seats.py](backend/tests/test_add_seats.py) |
| Ticket counts must be valid; booking stores the price at booking time; insufficient seats, sold-out, and started-event bookings do not alter inventory. | [test_booking.py](backend/tests/test_booking.py) |
| Concurrent bookings cannot oversell seats. | [test_concurrency.py](backend/tests/test_concurrency.py) |
| Members see only their own bookings, newest first, with cancellation eligibility. | [test_my_bookings.py](backend/tests/test_my_bookings.py) |
| Cancellation is limited to the owner, can happen only once and before the event starts, and restores seats once. | [test_cancel.py](backend/tests/test_cancel.py), [test_concurrency.py](backend/tests/test_concurrency.py) |
| Concurrent cancellation changes a booking and returns its seats only once. | [test_concurrency.py](backend/tests/test_concurrency.py) |
| Admin seeding hashes passwords, promotes an existing account, and is safe to repeat. | [test_user_service.py](backend/tests/test_user_service.py) |

## Run locally

### Prerequisites

- Python 3.11
- Node.js and npm
- PostgreSQL
- Git

The commands below assume PostgreSQL is running locally and that the PostgreSQL role `postgres` can create databases. Adjust the role, host, or port for your installation.

### Create the databases

**Windows PowerShell** (with PostgreSQL's `psql` available in `PATH`):

```powershell
psql -U postgres -h localhost -c "CREATE DATABASE tickets_dev;"
psql -U postgres -h localhost -c "CREATE DATABASE tickets_test;"
```

**macOS or Linux:**

```sh
createdb -U postgres tickets_dev
createdb -U postgres tickets_test
```

### Configure and start the backend

From the repository root, create and activate a virtual environment, then enter `backend/`.

**Windows PowerShell:**

```powershell
py -3.11 -m venv backend\.venv
.\backend\.venv\Scripts\Activate.ps1
Set-Location backend
python -m pip install -r requirements.txt
Copy-Item .env.example .env
```

**macOS or Linux:**

```sh
python3.11 -m venv backend/.venv
source backend/.venv/bin/activate
cd backend
python -m pip install -r requirements.txt
cp .env.example .env
```

Edit `backend/.env` (do not commit it):

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | SQLAlchemy URL for the development database, normally ending in `/tickets_dev`. |
| `TEST_DATABASE_URL` | SQLAlchemy URL for the test database, ending in `/tickets_test`. Backend tests recreate tables in this database; never point it at development or production data. |
| `JWT_SECRET` | Secret used to sign access tokens. Replace the example value with a long, private random value. |
| `ADMIN_NAME` | Name for the administrator created by the seed script. |
| `ADMIN_EMAIL` | Email address used to log in as the seeded administrator. |
| `ADMIN_PASSWORD` | Password assigned by the administrator seed script. Replace the example value with a private password. |

The example database URLs use the `postgresql+psycopg` SQLAlchemy driver. URL-encode special characters in a database password; for example, encode `@` as `%40`, `:` as `%3A`, and `%` as `%25` before placing it in the URL.

Apply migrations, seed an administrator, optionally seed eight demo events, and start the API from `backend/`:

```sh
alembic upgrade head
python -m scripts.seed_admin
python -m scripts.seed_demo_events
uvicorn app.main:app --reload
```

The demo event seeder skips event codes that already exist. To log in to the admin screens, use the `ADMIN_EMAIL` and `ADMIN_PASSWORD` values configured in `backend/.env`. The API listens at `http://127.0.0.1:8000`; its CORS configuration allows the Vite origins on port 5173.

### Configure and start the frontend

In another terminal, enter `frontend/`, install dependencies, and copy the API URL example.

**Windows PowerShell:**

```powershell
Set-Location frontend
npm install
Copy-Item .env.example .env
npm run dev
```

**macOS or Linux:**

```sh
cd frontend
npm install
cp .env.example .env
npm run dev
```

`frontend/.env.example` sets `VITE_API_URL=http://127.0.0.1:8000`. Change it if the backend is hosted elsewhere. Vite prints the local frontend URL when the development server starts.

### Run tests and coverage

Run backend commands from `backend/` with its virtual environment active:

```sh
pytest -q
pytest --cov=app --cov-report=term-missing --color=no
```

Run frontend commands from `frontend/`:

```sh
npm test
npm run coverage
```

## Screenshots

### Login
![Login page](docs/screenshots/login.png)

### Register
![Register page](docs/screenshots/register.png)

### Events dashboard
![Events dashboard](docs/screenshots/events.png)

### Search and filters
![Search and filters](docs/screenshots/search.png)

### Booking tickets
![Booking dialog](docs/screenshots/booking.png)

### My Bookings
![My Bookings page](docs/screenshots/my-bookings.png)

### Admin
![Admin page](docs/screenshots/admin.png)

### Mobile view
![Mobile view](docs/screenshots/mobile.png)

## Test reports

- Backend: **78 passed; 99% total application coverage.** [Full report](docs/backend-test-report.txt)
- Frontend: **98 passed across 19 test files; 96.13% statements, 86.18% branches, 99.34% functions, and 96.03% lines.** [Full report](docs/frontend-test-report.txt)

## My AI Usage

- Tools used: GitHub Copilot in VS Code (Agent mode) and Claude (chat).
- Claude was used for project planning, setup help, writing task prompts, and reviewing results.
- Copilot was used to write tests, code, and commits from those prompts.
- The project history records `Co-authored-by` trailers on AI-assisted commits.
- The `prompts/` directory is reserved for AI chat histories; the tracked repository currently contains only its `.gitkeep` placeholder.

### My reflection

I used Claude to plan the project, guide me through the setup and write the task prompts, and I used GitHub Copilot in VS Code (Agent mode) to write the tests, code and commits from those prompts. AI made the work much faster, but it only worked well because I checked every step: I ran pytest myself, read each commit command before approving it, and tested the finished app by hand in the API docs and the browser. Several things needed correcting along the way. On Windows, `requirements.txt` was saved in the wrong encoding and Git showed it as a binary file, so I regenerated it as plain text, and some of my early files were empty because I created them without pasting in the code, which the failing tests made obvious. In the commit `ccd3306`, a wrong test expectation in the event search tests was corrected, and I read the diff to make sure the assertions had become stricter, not weaker. The part I learned the most from was booking: reading the seats and then writing them can oversell, so booking uses a single conditional UPDATE inside a transaction, and I wrote concurrency tests with ten simultaneous requests for five seats and ran them several times to confirm that exactly five succeed. Writing the failing test first and then the code gave me a safety net, so it was easy to see when generated code or a generated test was wrong. Next time I would ask the AI to explain unfamiliar code before accepting it.

This reflection was drafted with Claude and edited by me. 

## Project structure

```text
backend/
  alembic/             Database migration environment and revisions
  app/
    routers/           HTTP endpoints
    services/          Authentication, event, and booking rules
    models.py          SQLAlchemy tables
    schemas.py         Pydantic API schemas
    dependencies.py    Authentication and role dependencies
  scripts/             Admin and demo-event seeders
  tests/               Backend tests
frontend/
  src/
    api/               API clients
    components/        Shared UI and dialogs
    context/           Authentication context
    pages/             Application screens
    utils/             Formatting and form helpers
docs/
  backend-test-report.txt
  frontend-test-report.txt
  screenshots/
prompts/
```

## Known limitations and next steps

- Access tokens are stored in browser `localStorage`; a refresh-token flow is not implemented.
- Event and booking lists do not implement pagination.
- Email confirmation and password-reset flows are not implemented.
- The application records bookings and totals but does not integrate a payment processor.
- Screenshots and the personal reflection above are placeholders to be completed by the project author.
