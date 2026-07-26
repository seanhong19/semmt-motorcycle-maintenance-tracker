# SEMMT — Motorcycle Maintenance Tracker

Track motorcycle mileage, service intervals and workshop visits, with
traffic-light reminders for what's overdue, due soon, or fine.

## Structure

```
client/    React 19 + Vite frontend
server/    Express + Prisma API (PostgreSQL / Neon)
```

The two halves are independent npm packages with no root `package.json` —
install and run them separately, in two terminals.

## Prerequisites

- Node.js 20+ (developed on 24)
- A PostgreSQL database (the project uses Neon)

## Setup

```sh
# Backend
cd server
cp .env.example .env        # then fill in DATABASE_URL and JWT_SECRET
npm install
npx prisma generate

# Frontend
cd ../client
cp .env.example .env        # VITE_API_URL, defaults to http://localhost:3000/api
npm install
```

## Running

Two terminals:

```sh
cd server && npm run dev    # http://localhost:3000
cd client && npm run dev    # http://localhost:5173
```

Check the API is up: `curl http://localhost:3000/api/health`

## ⚠️ Always run Prisma commands from `server/`

This is not a style preference — getting it wrong fails **silently**.

```sh
cd server
npx prisma validate
npx prisma migrate dev
npx prisma studio
```

Two independent reasons:

1. **Config discovery is CWD-only.** Prisma looks for `prisma.config.ts` in the
   current directory only — it does not walk up parent directories. If it finds
   nothing it does **not** error; it falls back to built-in defaults and carries
   on with the wrong settings.
2. **`dotenv` resolves `.env` from `process.cwd()`**, not from the location of
   the file that imports it. Prisma 7 does no `.env` loading of its own, so
   running from the repo root would leave `DATABASE_URL` undefined.

The `--config` flag does not rescue this: `--config server/prisma.config.ts` run
from the root would still look for `<root>/.env`. `cd server` is the only
arrangement where config discovery and env loading agree.

Note that the paths *inside* `prisma.config.ts` (`prisma/schema.prisma`,
`prisma/migrations`) are resolved relative to the config file's own directory, so
they are correct as written and must not be changed.

## Scripts

**client/**

| Script | Does |
|---|---|
| `npm run dev` | Vite dev server |
| `npm run build` | Production build to `client/dist` |
| `npm run lint` | ESLint |
| `npm run preview` | Serve the production build |

**server/**

| Script | Does |
|---|---|
| `npm run dev` | Express with `--watch` reload |
| `npm start` | Express, no watch |
| `npm run prisma:generate` | Regenerate Prisma Client |
| `npm run prisma:migrate` | Create + apply a migration |
| `npm run prisma:studio` | Prisma Studio |

## Current state

The frontend is complete against **mock data** (`client/src/mocks/data.js`) —
all 11 routes render, with fixtures shaped to the Prisma models.

The backend is **scaffolding only**. Every route handler returns `501 Not
Implemented`; each file documents the endpoints it should contain and the schema
constraints that apply. Wiring the client to the API is the next pass.

## API surface (planned)

| Base | Resource |
|---|---|
| `/api/auth` | register, login, me |
| `/api/motorcycles` | CRUD |
| `/api/intervals` | CRUD, filtered by motorcycle |
| `/api/workshops` | CRUD |
| `/api/services` | CRUD |
| `/api/dashboard` | derived reminders + status counts |
| `/api/health` | liveness probe |
