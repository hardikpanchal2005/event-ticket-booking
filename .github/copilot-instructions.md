# Project instructions (Event Ticket Booking System)

## Stack
- Backend (`backend/`): Python 3.11, FastAPI, SQLAlchemy 2 (typed `Mapped` models), Alembic, PostgreSQL, Pydantic v2, bcrypt, PyJWT, pytest + TestClient.
- Frontend (`frontend/`): React with JavaScript (no TypeScript), Vite, Tailwind CSS, react-router-dom, Vitest + React Testing Library.
- Config comes from `backend/.env` via `app/config.py`. Never read, print or commit `.env`.

## Backend layout and style
- `app/routers/` handles HTTP only. `app/services/` holds business rules. `app/models.py` has the tables. `app/schemas.py` has Pydantic models. `app/dependencies.py` has `get_current_user` and `require_admin`.
- Money is stored as integer paise (`price_paise`, `total_price_paise`). All datetimes are timezone-aware UTC.
- Use clear names, type hints and short docstrings. Keep functions small (SOLID).
- Errors use FastAPI's `{"detail": "..."}` with clear messages: 401 not logged in, 403 forbidden, 404 not found, 409 duplicate or conflict (duplicate email, duplicate event code, already cancelled), 400 for business-rule failures (too many tickets, past event, cancelling after start), 422 for malformed bodies.
- Ticket and seat counts use Pydantic `Field(strict=True, ge=1)`, so text and decimals are rejected.
- Registration never accepts a `role`. Admins come from a seed script.
- Seat changes must be atomic: use one conditional UPDATE inside the transaction and check the row count. Never read-then-write.

## API contract (all under /api)
- Auth: POST /auth/register, POST /auth/login
- Events: POST /events (admin), GET /events (upcoming only), GET /events/search (name, venue, category, date_from, date_to, min_price, max_price), PUT /events/{id} (admin), DELETE /events/{id} (admin)
- Seats: POST /events/{id}/add-seats (admin, body {"seats": n})
- Bookings: POST /events/{id}/book (body {"tickets": n}), GET /bookings/me, POST /bookings/{id}/cancel (owner only)
- Declare /events/search before /events/{id}.

## Business rules
- Event code is unique (reject duplicates on create and update with 409).
- Tickets: whole number >= 1 and <= seats available; on any failure seats stay unchanged.
- No booking of events that have already started.
- A booking stores user, event, tickets, total price (price at booking time x tickets), booked_at and status CONFIRMED or CANCELLED.
- Cancel: owner only, only before the event starts, returns tickets to the seats, cannot cancel twice.

## Process (TDD)
- Always work Red -> Green -> Refactor. Write the tests first, run them, and confirm they fail for the right reason. Then write the minimum code. Then refactor with tests green.
- Tests use the `db_session` and `client` fixtures in `backend/tests/conftest.py` and only touch the `_test` database.
- Do only the task asked. Do not edit unrelated files. Ask before installing packages beyond the ones named in the task.

## Git
- Small commits, one per Red / Green / Refactor step: `test:`, `feat:`, `refactor:`, `fix:`, `docs:`, `chore:`.
- Stage specific paths only (never `git add .`). Never commit `.env`, `.venv`, `node_modules` or `__pycache__`.
- Every commit message ends with two empty lines, then these two trailers (use `git commit --cleanup=verbatim`):
  Co-authored-by: Claude <noreply@anthropic.com>
  Co-authored-by: GitHub Copilot <AI@users.noreply.github.com>
- Add a short dated entry to `DEVLOG.md` after each task.

## Frontend
- Use React with JavaScript only (no TypeScript), function components, and hooks.
- Use Tailwind utility classes only; do not add another CSS framework or inline style attributes unless unavoidable.
- Organize frontend code under `src/api`, `src/context`, `src/components`, `src/pages`, and `src/utils`.
- Every screen must include loading, empty, and error states.
- Build mobile-first, responsive layouts with accessible labelled fields, visible focus rings, `aria-live` error messages, and submit buttons disabled while submitting.
- Format paise as rupees with `Intl` locale `en-IN`, omitting decimals for whole rupees. Display dates in the user's local time.
- Design tokens: Evently brand indigo (`indigo-600`, hover `indigo-700`), amber-400 accent, slate neutrals, slate-50 page background, white rounded-2xl cards with slate-200 borders and soft shadows, semibold slate-900 headings, emerald success, rose errors, and the system font stack.
- The application name is "Evently".