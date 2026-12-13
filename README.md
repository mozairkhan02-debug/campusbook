# CampusBook

A full-stack web app for booking classrooms, labs and seminar halls on a campus.
Students register, browse rooms, book a time slot, and cancel their own bookings.
Admins manage rooms. The server refuses double bookings.

**Stack:** Node.js 22, Express 5, SQLite (better-sqlite3), JWT authentication, bcrypt password hashing, vanilla HTML/CSS/JS front end. No build step.

## Run it

```bash
npm install
npm start
# open http://localhost:3000
```

Demo admin account (created on first run): `admin@campus.edu` / `admin123`.
**Change this password and set `JWT_SECRET` before any real deployment** (see `.env.example`).

Set environment variables with your shell, for example:

```bash
JWT_SECRET="a-long-random-string" PORT=4000 npm start
```

## Test it

```bash
npm test
```

7 API tests cover registration, login, role checks, overlap rules, time validation and cancellation.

## Run with Docker

```bash
docker build -t campusbook .
docker run -p 3000:3000 -e JWT_SECRET=change-me -v campusbook-data:/app campusbook
```

## Features

- Register / login (JWT, 8 hour expiry)
- Rooms with type and capacity, filter by type or minimum capacity
- Booking rules: end after start, not in the past, max 4 hours, no overlap with another booking
- Students cancel only their own bookings; admins can cancel any
- Admin can add and delete rooms
- Responsive UI with light/dark mode

## API

All routes except register and login need `Authorization: Bearer <token>`.

| Method | Route | Purpose |
|---|---|---|
| POST | /api/auth/register | Create student account |
| POST | /api/auth/login | Get a token |
| GET | /api/auth/me | Current user |
| GET | /api/rooms?type=&minCapacity= | List rooms |
| POST | /api/rooms | Add room (admin) |
| DELETE | /api/rooms/:id | Delete room (admin) |
| GET | /api/bookings?roomId=&date=&mine= | List bookings |
| POST | /api/bookings | Create booking |
| DELETE | /api/bookings/:id | Cancel booking (owner or admin) |

## Project layout

```
server.js            start the server
src/app.js           Express app setup
src/db.js            schema and seed data
src/auth.js          JWT helpers and role middleware
src/routes/          auth, rooms, bookings
public/              front end (index.html, app.js, style.css)
tests/api.test.js    API tests
docs/REPORT.docx     project report
```

## Known limitations

- No email verification or password reset.
- Login has no rate limiting.
- Times are stored in UTC and shown in the browser's local time zone.
- Single SQLite file, so it suits one server, not a cluster.

## License

MIT
