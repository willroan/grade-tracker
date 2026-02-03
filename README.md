Atlas Grade Tracker is a full-stack Next.js app that tracks weighted grade categories and assignment scores with secure email/password sign-in.

## Getting Started

1) Install dependencies:

```bash
npm install
```

2) Create a local environment file:

```bash
cp .env.example .env.local
```

Replace `DATABASE_URL` with your Neon Postgres connection string and
replace `NEXTAUTH_SECRET` with a long random string.

3) Initialize the database:

```bash
npx prisma migrate dev --name init
```

4) Run the dev server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Features

- Weighted grade categories and assignment tracking.
- Live overall grade based on category weights.
- Email/password authentication with secure password hashing.
- Password reset flow with one-time tokens.
- Multiple subjects with separate gradebooks.

## Deploy (Vercel + Neon)

1) Create a Neon database and copy the Postgres connection string.
2) Set `DATABASE_URL` and `NEXTAUTH_SECRET` in Vercel project settings.
3) Deploy on Vercel.
4) Run migrations against Neon:

```bash
npx prisma migrate deploy
```
