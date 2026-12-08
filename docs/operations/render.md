# Render operations

The `render.yaml` Blueprint provisions PostgreSQL, Redis, the API web service and static frontend.

The API service build runs Prisma generation and monorepo build. `preDeployCommand` applies production migrations. The health endpoint is `/health`.

Set `APP_ORIGIN` to the deployed frontend origin and `VITE_API_URL` to `https://<api-host>/api`.

Deploy the worker as a separate Render Background Worker using:
- Build command: `npm install && npm run db:generate && npm --workspace apps/worker run build`
- Start command: `npm run start:worker`

The worker is intentionally not included as a web service in the initial Blueprint because Render worker service configuration and plan availability should be selected deliberately.
