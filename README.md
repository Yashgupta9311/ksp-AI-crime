# SCRB Crime Intelligence Platform

An AI-powered crime intelligence platform built for the **State Crime Records Bureau (SCRB), Karnataka State Police**. Officers can query real crime-record data using natural language — typed or spoken, in English, Hindi, or Kannada — and instantly get an answer, the auto-generated SQL query behind it, and a chart or table.

Built for **KSP Datathon 2026**.

> ⚠️ **Demo Login (for evaluation):** `admin@ksp.gov.in` / `admin123`
> Log in at the live deployment below to test the app directly.

> **Data note:** This prototype is seeded with **real, publicly available crime-record data** (the KSP dataset on Kaggle) — real IPC section codes, real district/station names, and 1000+ real officer names — rather than synthetic/mock data. Case totals shown in the seeded database reflect that real dataset (~700+ cases at time of writing).

---

## Table of Contents

- [Features](#features)
- [Architecture](#architecture)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Setup & Installation](#setup--installation)
- [Environment Variables](#environment-variables)
- [Running Locally](#running-locally)
- [Database Seeding & Test Accounts](#database-seeding--test-accounts)
- [Security Notes](#security-notes)
- [Deployment](#deployment)
- [API Overview](#api-overview)
- [Known Limitations / Future Work](#known-limitations--future-work)

---

## Features

- **Natural-language chat** — ask questions in plain English/Hindi/Kannada; the AI layer generates SQL, runs it against the crime database, and explains the result in plain language
- **Voice input** — browser-based speech recognition in English, Hindi, and Kannada
- **Auto-visualization** — results render as a line chart, bar chart, or data table depending on the query
- **Crime hotspot map** — interactive map (Leaflet) with density-based risk scoring
- **Trend analytics** — filterable by district, crime type, and year
- **Live intelligence alerts** — statistical (z-score) anomaly detection on crime spikes
- **Role-based access control** — Inspector (station-level), SP (district-level), SCRB Admin (state-level); every query is automatically scoped to the logged-in officer's jurisdiction
- **PDF export** — one-click export of a chat/investigation session as a PDF report
- **Secure authentication** — JWT stored in an `httpOnly`, `Secure`, `SameSite=None` cookie; brute-force lockout after repeated failed logins
- **Admin panel** — SP/SCRB Admin can onboard new officer accounts from within the app

---

## Architecture

```
                     ┌───────────────────────────────┐
                     │   React + Vite Frontend       │
                     │   (Zoho Catalyst Slate)       │
                     └───────────────┬───────────────┘
                                     │  HTTPS
                                     ▼
                     ┌───────────────────────────────┐
                     │  Node.js + Express API        │
                     │  (Zoho Catalyst AppSail)       │
                     └───┬───────────┬───────────┬───┘
                         │           │           │
                         ▼           ▼           ▼
             ┌────────────────┐ ┌──────────┐ ┌──────────────────┐
             │ PostgreSQL      │ │  Groq    │ │ Redis (Upstash)  │
             │ (Neon) + Prisma │ │  LPU AI  │ │ Chat history     │
             └────────────────┘ └──────────┘ └──────────────────┘
```

Auth: JWT is issued on login and set as an `httpOnly` cookie. Every subsequent request carries the cookie automatically; the backend verifies it on each protected route and derives the officer's role + jurisdiction scope from the token before running any query.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, Vite, React Router, Recharts, React-Leaflet, Lucide Icons |
| Backend | Node.js, Express 5 |
| Database | PostgreSQL (Neon, serverless) via Prisma ORM |
| Cache | Redis (Upstash) — per-session chat history |
| AI / LLM | Groq API (LPU inference) — text-to-SQL generation + result explanation |
| Auth | JWT in httpOnly Secure cookies |
| Voice | Web Speech API (browser-native) |
| Hosting | Zoho Catalyst — AppSail (backend), Slate (frontend) |

---

## Project Structure

```
ksp-crime-ai/
├── backend/
│   ├── src/
│   │   ├── server.js              # Express app entry point, CORS + middleware setup
│   │   ├── routes/
│   │   │   ├── auth.js            # login, create-user, change-password, seed-admin
│   │   │   ├── chat.js            # NL chat -> AI -> SQL -> result
│   │   │   ├── cases.js           # case listing/stats
│   │   │   ├── analytics.js       # trends, alerts, hotspots, intelligence
│   │   │   ├── network.js         # network/relationship analysis
│   │   │   └── pdfexpo.js         # PDF export of chat/investigation sessions
│   │   ├── middleware/
│   │   │   └── auth.js            # verifyToken, requireRole, applyDataScope
│   │   ├── services/
│   │   │   └── text2sql.js        # Groq-powered NL -> SQL + explanation
│   │   └── .env                   # local environment variables (not committed)
│   ├── prisma/
│   │   └── schema.prisma          # database schema
│   └── package.json
│
├── frontend/
│   ├── src/
│   │   ├── pages/                 # Login, Dashboard, Chat, Analytics, ChangePassword, CreateUser
│   │   ├── components/            # Layout, shared UI
│   │   ├── context/
│   │   │   └── AuthContext.jsx    # auth state (role/name; token lives in httpOnly cookie)
│   │   ├── services/
│   │   │   └── api.js             # axios instance, withCredentials, all API calls
│   │   └── main.jsx
│   ├── catalyst.json              # Zoho Catalyst Slate deployment config
│   └── package.json
│
└── README.md
```

---

## Setup & Installation

### Prerequisites

- Node.js **v18+** (tested on v22)
- A PostgreSQL database (this project uses [Neon](https://neon.tech) — free tier works)
- A Redis instance (this project uses [Upstash](https://upstash.com) — free tier works)
- A [Groq API key](https://console.groq.com/keys) (free tier available)

### 1. Clone the repository

```bash
git clone <YOUR_REPO_URL>
cd ksp-crime-ai
```

### 2. Backend setup

```bash
cd backend
npm install
```

Create `backend/.env` (see [Environment Variables](#environment-variables) below), then generate the Prisma client and push the schema:

```bash
npx prisma generate
npx prisma db push
```

### 3. Frontend setup

```bash
cd ../frontend
npm install
```

Create `frontend/.env`:

```
VITE_API_URL=http://localhost:5000
```

---

## Environment Variables

**`backend/.env`**

```env
DATABASE_URL=postgresql://<user>:<password>@<host>/<db>?sslmode=require
GROQ_API_KEY=<your_groq_api_key>
JWT_SECRET=<a_long_random_secret_string>
REDIS_URL=rediss://<user>:<password>@<host>:<port>
PORT=5000
FRONTEND_URL=http://localhost:5173
```

**`frontend/.env`**

```env
VITE_API_URL=http://localhost:5000
```

> When deploying to Zoho Catalyst AppSail, set these same variables in the Catalyst Console under your AppSail environment's **Environment Variables** section — the `.env` file is only read locally and is **not** used in the deployed Catalyst environment.

---

## Running Locally

**Backend:**

```bash
cd backend
node src/server.js
```

**Frontend** (in a separate terminal):

```bash
cd frontend
npm run dev
```

The app will be available at `http://localhost:5173`, talking to the API at `http://localhost:5000`.

---

## Database Seeding & Test Accounts

The real KSP crime dataset (from Kaggle) should be imported into the `Case` table (see `prisma/schema.prisma` for the expected columns — district, station, IPC section, crime type, date, etc.) before running queries, otherwise the AI chat will have no data to query against.

### Creating the first admin account

A one-time seeding route creates the first SCRB Admin account:

```
POST /auth/seed-admin
```

This route is **self-limiting by design** — it checks whether an `scrb_admin` account already exists and refuses to run again if one does (`"Admin already exists"`). It does **not** need to be removed after use, but you may choose to comment it out in `routes/auth.js` once your real admin account is created, as an extra precaution.

**Demo credentials (for testing/evaluation only):**

| Field | Value |
|---|---|
| Email | `admin@ksp.gov.in` |
| Password | `admin123` |

> ⚠️ **These are demo credentials seeded by `/auth/seed-admin` for evaluation purposes only.** In any real deployment, log in with these once, then immediately use the in-app **Change Password** flow (`mustChangePassword` is enforced on first login) and create your own named admin/officer accounts via **Manage Users** (`POST /auth/create-user`, restricted to SP/SCRB Admin roles) instead of continuing to use the shared demo login.

### Creating additional officer accounts

Once logged in as an SP or SCRB Admin, use the **Manage Users** screen (or `POST /auth/create-user`) to create Inspector/SP accounts scoped to a specific station or district. This means reviewers/judges do not need to share or reuse the demo admin login — they can create their own test account through the app itself.

---

## Security Notes

- Authentication tokens are stored in **httpOnly, Secure, SameSite=None cookies** — never in `localStorage` — so they aren't readable by client-side JavaScript.
- Passwords are hashed with **bcrypt** (cost factor 12) before storage.
- Login attempts are rate-limited per account: **3 failed attempts locks the account for 30 minutes.**
- All data-returning routes apply **role-based scoping** (`applyDataScope` middleware) at the query level — an Inspector's queries are always constrained to their own `stationId`, an SP's to their `districtId`, regardless of what the natural-language question asks.
- Generated SQL is checked against a denylist of destructive keywords (`DROP`, `DELETE`, `UPDATE`, `INSERT`, `TRUNCATE`) before execution, as a safety net against the AI generating a mutating query.

---

## Deployment

This project is deployed on **Zoho Catalyst**:

- **Backend** → Catalyst **AppSail** (Node.js runtime)
- **Frontend** → Catalyst **Slate** (static hosting)

```bash
# Backend
cd backend
catalyst deploy --only appsail

# Frontend
cd frontend
npm run build
catalyst deploy --only slate
```

**Live deployment:** https://ksp-crime-ai-udptzfqn.onslate.in

> Remember to set all backend environment variables (see above) in the Catalyst Console for each environment (Development / Production) you deploy to — they are not carried over automatically from a local `.env` file.

---

## API Overview

| Method | Route | Description | Auth |
|---|---|---|---|
| POST | `/auth/login` | Log in, sets auth cookie | Public |
| POST | `/auth/create-user` | Create a new officer account | SP / SCRB Admin |
| POST | `/auth/change-password` | Change own password | Authenticated |
| POST | `/auth/seed-admin` | One-time first-admin bootstrap | Public (self-limiting) |
| POST | `/chat` | Ask a natural-language crime-data question | Authenticated |
| POST | `/chat/history/:sessionId/clear` | Clear a chat session's history | Authenticated |
| GET | `/cases` | List cases (scoped to role) | Authenticated |
| GET | `/cases/stats` | Case statistics | Authenticated |
| GET | `/analytics/trends` | Crime trend data | SP / SCRB Admin |
| GET | `/analytics/alerts` | Live intelligence alerts | SP / SCRB Admin |
| GET | `/analytics/hotspots` | Crime hotspot clusters | SP / SCRB Admin |
| GET | `/network` | Network/relationship analysis | SCRB Admin |
| POST | `/export/pdf` | Export a chat session as PDF | Authenticated |
| GET | `/health` | Health check | Public |

---

## Known Limitations / Future Work

- Predictive policing (forecasting hotspots ahead of time) is not yet implemented
- No live integration with an FIR e-filing system — data is currently imported from the static Kaggle dataset
- No native mobile app yet — the web app is responsive but not a packaged mobile client
- Voice support currently covers English, Hindi, and Kannada only
- No audit-log UI yet for reviewing who ran which query (queries are logged in `QueryLog` in the database, but not yet surfaced in the UI)
