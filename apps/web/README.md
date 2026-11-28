# Nuxt Minimal Starter

Look at the [Nuxt documentation](https://nuxt.com/docs/getting-started/introduction) to learn more.

## Setup

Make sure to install dependencies:

```bash
# npm
npm install

# pnpm
pnpm install

# yarn
yarn install

# bun
bun install
```

## Environment Variables

This app expects Neon + Clerk env vars (both locally and on Vercel):

- `DATABASE_URL_UNPOOLED` - direct Neon owner connection, used only by migrations and verified Clerk webhooks
- `DATABASE_AUTHENTICATED_URL` - Neon connection for the `livestocka_app` login role (must not have `BYPASSRLS`)
- `NUXT_PUBLIC_CLERK_PUBLISHABLE_KEY` - Clerk public key
- `CLERK_SECRET_KEY` - Clerk secret key
- `CLERK_JWT_KEY` - optional PEM public key from Clerk Dashboard → API keys → Show JWT public key; must match the publishable key's Clerk instance
- `CLERK_WEBHOOK_SECRET` - Clerk webhook signing secret

## Neon schema and row security

The canonical migrations live in `apps/web/migrations/`. Run them in order from this directory with `npm run migrate`; the runner tracks completed migrations in `schema_migrations` and validates that every application table has RLS enabled and forced.

The migration creates a `users` profile table keyed by Clerk's text user ID, aligns `farms.owner_id` to that same text ID, creates all farm data tables, and then installs tenant policies. The app keeps authentication in Clerk; `users` stores local profile and ownership data.

Set a password for the migration-created `livestocka_app` role in Neon, then use its connection string for `DATABASE_AUTHENTICATED_URL`. Keep `DATABASE_URL_UNPOOLED` private and use it only for migrations and the signature-verified Clerk webhook. API queries run as `livestocka_app`, and each SQL transaction receives the verified Clerk subject before the query so RLS policies enforce farm ownership.

On Vercel, add them in **Project Settings → Environment Variables** (Vercel does not automatically load `apps/web/.env` into production).

For sign-in, configure the Clerk application with the same deployed domain and enable the email/password and OAuth methods your users need. Provide the Clerk publishable and secret keys locally and in Vercel. The Neon connection string is used only by server API routes.

## Development Server

Start the development server on `http://localhost:3000`:

```bash
# npm
npm run dev

# pnpm
pnpm dev

# yarn
yarn dev

# bun
bun run dev
```

## Production

Build the application for production:

```bash
# npm
npm run build

# pnpm
pnpm build

# yarn
yarn build

# bun
bun run build
```

Locally preview production build:

```bash
# npm
npm run preview

# pnpm
pnpm preview

# yarn
yarn preview

# bun
bun run preview
```

Check out the [deployment documentation](https://nuxt.com/docs/getting-started/deployment) for more information.
