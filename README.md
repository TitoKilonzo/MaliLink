# MaliLink

Trust-first Kenyan property marketplace for land, residential and commercial property.

## Included
- React + TypeScript + Vite frontend
- Express + TypeScript API
- PostgreSQL + Prisma data model
- Redis + BullMQ worker foundation
- PWA manifest, service worker, install prompt and favicon assets
- Polar Night / Frost White / Aurora Green design system
- Render Blueprint (`render.yaml`)
- Docker development environment
- Secure-by-default API middleware, validation, rate limiting, helmet, CORS, structured errors
- Property listings, search, detail, seller listing creation, verification workflow foundations
- Demo seed data

## Important production boundary
This repository provides a deployable marketplace MVP foundation. It does **not** claim to provide legally sufficient title verification, regulated escrow, live payment custody, or completed government registry integrations. Payment and escrow are adapter boundaries only. Do not accept or hold real property purchase funds until Kenyan counsel and appropriately authorized partners approve the exact operating model. Registry results and professional findings must be independently obtained and reviewed.

## Requirements
- Node.js 22+
- npm 10+
- PostgreSQL 16+
- Redis 7+ (worker/background jobs)
- Docker (optional)

## Local setup
1. Copy `.env.example` to `.env` and set `JWT_ACCESS_SECRET` (32+ chars).
2. Start services: `docker compose up -d postgres redis`
3. Install: `npm install`
4. Generate Prisma client: `npm run db:generate`
5. Migrate: `npm run db:migrate`
6. Seed demo data: `npm run db:seed`
7. Start all apps: `npm run dev`

Frontend: http://localhost:5173 (proxies /api to the API)
API: http://localhost:4000
Health: http://localhost:4000/health

Demo account is not enabled by default. Register through the application. Seeded listings are public sample data and are clearly marked as demo inventory.

## Render deployment
1. Push this repo to GitHub/GitLab.
2. In Render: New > Blueprint > select the repo. `render.yaml` creates the web service and Postgres.
3. Done. Secrets are generated, migrations run automatically before each release, and the API serves the web app.

Details and optional steps (demo seed, split deploy, worker): `docs/operations/render.md`.

## Accounts and operations
- Register as **Buyer** or **Seller**. After signing in you land on `/dashboard`.
- **Sellers** create listings (they enter `PENDING_REVIEW`) and see their own listings, paged.
- **Admins** review pending listings (Publish / Reject). Only published listings appear on `/properties`.
- Make the first admin after registering: `npm run make-admin -- you@example.com` (on Render: run it in the service Shell). Sign out and in again afterwards.
- The dashboard has a sidebar layout: Overview (stats), My listings (status tabs, search, paging), New listing, and for admins a Review queue.
- Lists are paged server-side: `?page=` and `?limit=` on `/api/listings`, `/api/listings/mine` and `/api/admin/listings`; `/properties` keeps page, category and search in the URL.

## PWA
The app is installable on supported browsers over HTTPS. The service worker caches the app shell only; authenticated API responses and private documents are never cached. Android users can use the browser's Install app option or the in-app install prompt when supported.

## Security checklist before production
- Set all secrets through Render environment variables.
- Use a dedicated production database and Redis instance.
- Configure exact production CORS origins.
- Enable database backups and test restoration.
- Configure email/OTP provider before enabling production identity verification.
- Add KYC provider and professional credential verification integrations.
- Complete Kenyan privacy, estate agency, payment, escrow and consumer-law review.
- Conduct independent penetration testing.
- Configure Sentry or equivalent error tracking.
- Configure object storage with private buckets, malware scanning and signed URLs before accepting sensitive documents.
- Keep payment adapter in disabled/sandbox mode until authorized partners and legal agreements are in place.

## Architecture
- `apps/web`: public marketplace and role-aware portal shell
- `apps/api`: REST API and domain modules
- `apps/worker`: BullMQ worker
- `packages/contracts`: shared contracts
- `prisma`: relational schema and seed
- `docs`: architecture, security and operations notes

## Scripts
- `npm run dev`
- `npm run build`
- `npm run test`
- `npm run lint`
- `npm run db:generate`
- `npm run db:migrate`
- `npm run db:deploy`
- `npm run db:seed`
