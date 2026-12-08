# Render operations

`render.yaml` provisions one Node web service (`malilink`) and one PostgreSQL database (`malilink-db`).
The API serves the built web app from the same origin, so there is no CORS or `VITE_API_URL` to configure.

## Deploy
1. Push the repo to GitHub/GitLab.
2. Render Dashboard > New > Blueprint > select the repo > Apply.
3. Render builds with `npm ci --include=dev && npm run build`, runs `prisma migrate deploy` before each release, then starts `node apps/api/dist/server.js`.
4. `JWT_ACCESS_SECRET` is generated for you. `DATABASE_URL` is injected from the database.

## Health checks
- `/health/live` (used by Render): process is up, no database call.
- `/health`: readiness, includes a database check (returns 503 if the DB is down).

## Schema changes
Create migrations locally with `npm run db:migrate`, commit `prisma/migrations/`, and deploy. `preDeployCommand` applies them.

## Optional demo data
Run once from the Render shell: `ALLOW_DEMO_SEED=true npm run db:seed`. The seed refuses to run in production otherwise.
It creates a demo seller with a well-known password; delete that user before real use.

## Split deployment (static site + API)
Set `APP_ORIGIN` on the API to the site origin and `VITE_API_URL` (ending in `/api`) at web build time.

## Worker / Redis
Left out of the blueprint because the worker is a stub. Commented blocks in `render.yaml` show how to add them.
