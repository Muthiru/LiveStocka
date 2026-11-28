# Database migration source

The canonical, ordered Neon schema and RLS migrations are in [`apps/web/migrations`](../../apps/web/migrations). Run them with `npm run migrate` from the repository root or `npm run migrate` from `apps/web`.

The SQL files in this folder are historical fragments from the earlier schema work. Do not apply them to Neon; they are not part of the migration runner. `apps/web/migrations` is the only source of truth going forward.
