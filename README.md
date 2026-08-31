# PromptVault Admin

Separate Next.js admin panel for **PromptVault** (Expo mobile app lives in its own repo).

## Stack

- Next.js App Router
- Tailwind CSS
- PostgreSQL via Prisma (database name: `prompt`)
- JSON files in `data/` are seed source only

## Setup

```bash
npm install
cp .env.example .env.local
```

Use a **single** env file: `.env.local` (Next.js and Prisma both read it).

```
DATABASE_URL="postgresql://USER:PASSWORD@localhost:5432/prompt"
JWT_SECRET="change-me-in-local-env"
```

Then migrate, seed, and run:

```bash
npx prisma migrate dev --name init
npx prisma db seed
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Default login

- Email: `admin@promptvault.local`
- Password: `admin123`

Only **active** admin users can sign in. Deactive and blocked admins are locked out.

If the `admins` table is empty, a default admin is created from `ADMIN_EMAIL` / `ADMIN_PASSWORD`.

## Features

- Sign in (cookie session, checked against admin users)
- Dashboard stats (catalogue, app users, admin users)
- Prompt list / create / edit / delete
- App user CRUD with status: active / deactive / blocked
- Admin user CRUD with the same statuses (cannot remove the last active admin)
- Reports inbox (mark resolved)
- API docs (Swagger UI at `/docs`)

## API docs

After sign-in, open [http://localhost:3000/docs](http://localhost:3000/docs).

- **Admin APIs** — live cookie session endpoints (`/api/*`)
- **Mobile contract** — live public `/api/v1` API used by the Expo app

Source YAML:

- [`openapi/admin.yaml`](openapi/admin.yaml)
- [`openapi/mobile.yaml`](openapi/mobile.yaml)

JSON is also available at `GET /api/docs` when signed in (`{ admin, mobile }`).

Set `JWT_SECRET` in `.env.local` for app-user tokens.

## Relation to mobile app

The Expo app (`prompt/`) reads catalogue and posts reports via `EXPO_PUBLIC_API_URL` + `/api/v1`.

Google sign-in on device then `POST /api/v1/auth/google` to upsert `app_users` and receive a JWT.
