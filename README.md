<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/brand/banner-dark.svg?v=2">
    <img alt="HostelMS: A calm room, a good desk, and people who look out for you." src="docs/brand/banner-light.svg?v=2" width="100%">
  </picture>
</p>

<h1 align="center">HostelMS</h1>

<p align="center">A calm room, a good desk, and people who look out for you: a full-stack hostel management system for students and staff</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-18-20232A?logo=react&logoColor=61DAFB" alt="React 18">
  <img src="https://img.shields.io/badge/Vite-build-646CFF?logo=vite&logoColor=white" alt="Vite">
  <img src="https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white" alt="Express 5">
  <img src="https://img.shields.io/badge/SQL%20Server-mssql-CC2927?logo=microsoftsqlserver&logoColor=white" alt="SQL Server">
  <img src="https://img.shields.io/badge/Tailwind-3-06B6D4?logo=tailwindcss&logoColor=white" alt="Tailwind 3">
  <img src="https://img.shields.io/badge/JWT-bcrypt-000000?logo=jsonwebtokens&logoColor=white" alt="JWT and bcrypt">
  <img src="https://img.shields.io/badge/app-live%20on%20Render-46E3B7?logo=render&logoColor=black" alt="Live on Render">
</p>

<p align="center">A student portal and a staff dashboard on one Express + SQL Server API.</p>

| | |
|---|---|
| **Live app** | <https://hostel-management-system-lf7l.onrender.com> (free hosting: the first visit can take a minute) |
| **Repository** | <https://github.com/Turjo101365/Hostel-Management-System> |

<p align="center">
  <img src="docs/screens/overview.webp" width="1200" alt="HostelMS home page: &quot;A calm room, a good desk, and people who look out for you&quot;">
</p>

## Contents

- [Overview](#overview)
- [Screenshots](#screenshots)
- [Architecture](#architecture)
- [Request lifecycle](#request-lifecycle)
- [Quick start](#quick-start)
- [Configuration](#configuration)
- [Reliability](#reliability)
- [Limitations](#limitations)
- [Security and privacy](#security-and-privacy)
- [Credits](#credits)
- [Team](#team)

## Overview

Hostel offices juggle room allocation, fees, mess menus, repairs, visitors and leave on paper and spreadsheets. HostelMS gives students a portal to find, book and pay for a room, and gives wardens and administrators one dashboard for students, rooms, blocks, payments, fees and the mess menu.

Two rules hold everywhere: **staff routes need an admin token** (every `/api` management route checks the JWT and the Admin role), and **students and staff sign in separately**, each with their own password reset by email.

### Key features

- **Public rooms:** browse rooms and their details before signing in, and request a booking.
- **Student portal:** register, book and pay for a room, ask for another room, track everything on a dashboard.
- **Room change:** students ask for another room with a reason; an admin picks a free bed or rejects with a note, and both bed counts follow.
- **Repairs and leave:** students report what is broken in their room and ask for leave; roommates see the same repairs, and a leave request can be withdrawn until it is answered.
- **Staff dashboard:** charts and counts; manage students, rooms, blocks, booking requests, payments, fee structure, repairs, leave requests, mess menu and admins.
- **Admin invitations:** invite new admins by email.
- **Password reset:** time-limited email codes for students and staff.
- **UI:** responsive Tailwind layout, light / dark mode, toasts and paginated tables.

### Endpoints

| Method and path | Purpose |
|---|---|
| `POST /api/auth/register`, `/login`, `/forgot-password`, `/reset-password`; `GET` / `PUT /api/auth/me` | Staff accounts and profile |
| `POST /api/student-auth/register`, `/login`, `/forgot-password`, `/reset-password`; `GET /api/student-auth/me` | Student accounts |
| `GET /api/public/rooms`, `/api/public/rooms/{id}`, `POST /api/public/rooms/{id}/book` | Public room list, details and booking request |
| `GET /api/student/dashboard`, `POST /api/student/bookings/checkout` | Student dashboard and room payment |
| `GET` / `POST /api/student/room-changes`, `DELETE /api/student/room-changes/{id}` | Ask for another room, follow or cancel the request |
| `GET` / `POST /api/student/repairs` | Report a repair for the own room and follow it |
| `GET` / `POST /api/student/leaves`, `DELETE /api/student/leaves/{id}` | Ask for leave, or withdraw it before it is answered |
| `GET /api/room-changes`, `PUT /api/room-changes/{id}` | Admin-only: approve (with a chosen or the emptiest fitting room) or reject a room change |
| `/api/students`, `/api/rooms`, `/api/blocks`, `/api/payments`, `/api/mess` | Admin-only management (list, create, update, delete) |
| `/api/fees` | Admin-only fee structure (list, create, update, delete) |
| `/api/maintenance` | Admin-only repair requests per room |
| `/api/leaves` | Admin-only leave requests of students |
| `/api/booking-requests`, `/api/bookings`, `/api/admins`, `/api/dashboard`, `POST /api/invite-admin` | Admin-only bookings, admins, dashboard and invitations |
| `GET /api/health` | Up check |

## Screenshots

The public pages come from the live site. The room, student and staff pages were captured locally on SQL Server 2022 with made-up students.

<table>
<tr><td width="50%" valign="top"><img src="docs/screens/pages/home.webp" alt="Home"><br><sub><b>Home</b></sub></td><td width="50%" valign="top"><img src="docs/screens/pages/rooms.webp" alt="Rooms"><br><sub><b>Rooms</b></sub></td></tr>
<tr><td width="50%" valign="top"><img src="docs/screens/pages/about.webp" alt="About"><br><sub><b>About</b></sub></td><td width="50%" valign="top"><img src="docs/screens/pages/contact.webp" alt="Contact"><br><sub><b>Contact</b></sub></td></tr>
<tr><td width="50%" valign="top"><img src="docs/screens/pages/student-login.webp" alt="Student login"><br><sub><b>Student login</b></sub></td><td width="50%" valign="top"><img src="docs/screens/pages/student-register.webp" alt="Student registration"><br><sub><b>Student registration</b></sub></td></tr>
<tr><td width="50%" valign="top"><img src="docs/screens/pages/admin-login.webp" alt="Staff login"><br><sub><b>Staff login</b></sub></td><td width="50%" valign="top"><img src="docs/screens/pages/room-details.webp" alt="Room details"><br><sub><b>Room details</b></sub></td></tr>
<tr><td width="50%" valign="top"><img src="docs/screens/pages/student-dashboard.webp" alt="Student dashboard"><br><sub><b>Student dashboard</b></sub></td><td width="50%" valign="top"><img src="docs/screens/pages/student-room-change.webp" alt="Room change (student)"><br><sub><b>Room change (student)</b></sub></td></tr>
<tr><td width="50%" valign="top"><img src="docs/screens/pages/admin-dashboard.webp" alt="Staff dashboard"><br><sub><b>Staff dashboard</b></sub></td><td width="50%" valign="top"><img src="docs/screens/pages/admin-students.webp" alt="Students"><br><sub><b>Students</b></sub></td></tr>
<tr><td width="50%" valign="top"><img src="docs/screens/pages/admin-rooms.webp" alt="Rooms and beds"><br><sub><b>Rooms and beds</b></sub></td><td width="50%" valign="top"><img src="docs/screens/pages/admin-bookings.webp" alt="Booking requests"><br><sub><b>Booking requests</b></sub></td></tr>
<tr><td width="50%" valign="top"><img src="docs/screens/pages/admin-room-changes.webp" alt="Room changes (staff)"><br><sub><b>Room changes (staff)</b></sub></td><td width="50%" valign="top"><img src="docs/screens/pages/admin-payments.webp" alt="Payments"><br><sub><b>Payments</b></sub></td></tr>
</table>

## Architecture

```mermaid
flowchart LR
    S["Student"] --> W["React SPA"]
    A["Warden / admin"] --> W
    W -- "REST + JWT" --> X["Express 5 API"]
    X --> AU["Auth: staff and student<br/>bcrypt · JWT · roles"]
    X --> R["Admin router<br/>JWT + Admin role"]
    X --> P["Public and student routes"]
    AU --> DB[("SQL Server<br/>HostelDB")]
    R --> DB
    P --> DB
    X --> M["Nodemailer<br/>reset codes, invitations"]
```

| File | Responsibility |
|---|---|
| `backend/index.js` | Express app: auth, public, student and admin routes, error handler |
| `backend/HostelDB.sql`, `init-db.js`, `migrate.js` | SQL Server schema (users, invitations, blocks, rooms, students, payments, bookings, mess menu) and setup |
| `backend/src/` | Earlier modular controllers and models (rooms, payments, students) |
| `src/pages/` | Home, public rooms, student portal, staff dashboard and management pages |
| `src/auth/`, `src/services/` | Auth context and API client |
| `src/components/`, `src/theme/` | Layout, tables, charts, light / dark theme |

## Request lifecycle

A student booking a room:

```mermaid
sequenceDiagram
    participant S as Student
    participant W as SPA
    participant A as API
    participant D as SQL Server
    S->>W: choose a room
    W->>A: POST /api/public/rooms/{id}/book
    A->>D: create a booking request
    S->>W: pay for the room
    W->>A: POST /api/student/bookings/checkout (student JWT)
    A->>D: record the payment
    Note over A,D: a warden approves the request in the staff dashboard
    W->>A: GET /api/student/dashboard
    A-->>W: room, payment and request status
```

## Quick start

```bash
npm install && npm run dev                    # frontend → http://localhost:5173
cd backend && npm install
cp .env.example .env                          # SQL Server, JWT_SECRET, SMTP
npm run migrate && npm start                  # API on http://localhost:5000
```

Needs a reachable SQL Server instance; the schema is in `backend/HostelDB.sql`.

## Configuration

Settings come from `backend/.env`; see `backend/.env.example`.

| Var | Default | Meaning |
|---|---|---|
| `PORT`, `CLIENT_ORIGIN` | `5000`, `http://localhost:5173` | API port and allowed origin |
| `DB_SERVER`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASS` | `localhost`, `1433`, `HostelDB`, `sa` | SQL Server |
| `DB_ENCRYPT`, `DB_TRUST_CERTIFICATE` | `false`, `true` | Connection security |
| `JWT_SECRET` | random per run in development | Signs session tokens. Required in production: the API does not start without it |
| `RESET_CODE_TTL_MINUTES` | `15` | Password-reset code lifetime |
| `SMTP_SERVICE`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` | Gmail | Email for reset codes and invitations |

## Reliability

| Layer | What it does |
|---|---|
| Roles | One admin router applies JWT and Admin-role checks to every management route |
| Errors | A central error handler returns clean messages |
| Database | Parameterised queries through `mssql` |
| Setup | `init-db.js` and `migrate.js` create and update the schema |
| Password reset | Secure random six-digit code, stored hashed, blocked after 5 wrong tries; the code is only shown on screen in development |

## Limitations

- The API needs a reachable SQL Server. While the live demo's database is unreachable, its room list shows an error message.
- Online payment is recorded in the system; no real payment gateway is connected.
- `npm test` in `backend/` checks the helpers. The database tests start the API on temporary SQL Server databases: set `HOSTEL_DB_TESTS=1` and the `DB_*` settings of a server you can create databases on. CI runs them on SQL Server 2022.

## Security and privacy

- Passwords are hashed with bcrypt; sessions are JWTs; staff and student accounts are separate.
- Reset codes expire after 15 minutes.
- Keep database and SMTP credentials in `backend/.env` and out of git.

## Credits

- Open-source packages: React, React Router, Axios, Tailwind CSS, Recharts, lucide-react; Express, mssql, bcrypt, jsonwebtoken, Nodemailer.
- Original specification and notes: [docs/DOCUMENTATION.md](docs/DOCUMENTATION.md).
- License: none yet; all rights reserved by the author until one is added.

## Team

| Name | Role | GitHub |
|---|---|---|
| Tanmoy Chowdhury Turjo | Developer | [@Turjo101365](https://github.com/Turjo101365) |

---

<p align="center"><sub>Part of <a href="https://github.com/Turjo101365">Tanmoy Chowdhury Turjo</a>’s portfolio · <a href="https://turjo-portfolio.onrender.com">turjo-portfolio.onrender.com</a></sub></p>

## Docker

GitHub Actions (`.github/workflows/docker-publish.yml`) builds two images on every push and pushes them to Docker Hub from `main` and from `v*` tags:

| Image | What it runs | Port |
|---|---|---|
| `<dockerhub-user>/hostel-web` | the React frontend, served by nginx | 8080 |
| `<dockerhub-user>/hostel-api` | the Express API in `backend/` | 5000 |

```bash
docker run -p 5000:5000 --env-file backend/.env <dockerhub-user>/hostel-api
docker run -p 8080:8080 <dockerhub-user>/hostel-web
```

The API needs a reachable SQL Server (`DB_SERVER`, `DB_USER`, `DB_PASS`, `DB_NAME`, plus `JWT_SECRET` and the `SMTP_*` settings). Pass them at run time; `.env` files are kept out of the images. The frontend calls `http://<same host>:5000/api` unless you build it with `--build-arg VITE_API_BASE_URL=https://your-api/api`.
