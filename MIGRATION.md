# Neon and Clerk database setup

Clerk is the identity provider. Neon stores local user profiles, farms, and livestock records. The canonical schema and row-level security migrations are in [`apps/web/migrations`](apps/web/migrations).

## Environment

Set these values in `apps/web/.env.local` and in the deployment environment:

- `DATABASE_URL_UNPOOLED`: direct Neon owner URL, used only for migrations and verified Clerk webhooks.
- `DATABASE_AUTHENTICATED_URL`: URL for the restricted `livestocka_app` database role. It must not have `BYPASSRLS`.
- `NUXT_PUBLIC_CLERK_PUBLISHABLE_KEY` and `CLERK_SECRET_KEY`: from the same Clerk instance.
- `CLERK_WEBHOOK_SECRET`: signing secret from the Clerk webhook endpoint.

## Apply the schema

Run `npm run migrate` from the repository root. The runner applies numbered SQL files in order, records them in `schema_migrations`, then checks that every application table has row-level security enabled and forced.

Migration `001_initial_schema.sql` creates or reconciles the users, farms, cow, health, milk, heat, breeding, pregnancy, and alert tables. Clerk user IDs are stored as text in `users.id` and `farms.owner_id`. Existing farms are retained while `owner_id` is converted to text.

Migration `002_row_level_security.sql` creates the restricted login role and the farm-scoped policies. Set a password for that role in Neon, then put its connection string in `DATABASE_AUTHENTICATED_URL`. The app installs the verified Clerk subject in a transaction before each query, so RLS checks ownership at the database layer.

Use a Neon branch to validate schema changes before applying them to a production branch. The migration script requires a direct, non-pooled owner connection.
