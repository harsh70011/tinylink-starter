# TinyLink Starter (Node + Express)

This is a starter implementation for the TinyLink take-home assignment (short URL service).
It includes:
- Node.js + Express backend
- Postgres (pg) connection (suitable for Neon)
- Simple attractive UI (Tailwind CDN)
- All required endpoints and stable routes for automated testing

**Included uploaded assignment PDF:** `/Assignment (2).pdf` (original file provided). Please see the assignment spec in the PDF for requirements. fileciteturn0file0

## Quick start

1. Copy `.env.example` -> `.env` and set `DATABASE_URL` and `BASE_URL` (e.g., https://your-app.vercel.app)
2. `npm install`
3. `npm start`

## Endpoints (implemented)
- `GET /` - Dashboard (UI)
- `GET /healthz` - Healthcheck
- `POST /api/links` - Create link (409 if exists)
- `GET /api/links` - List all links
- `GET /api/links/:code` - Stats for one code
- `DELETE /api/links/:code` - Delete link
- `GET /:code` - Redirect (302 or 404)

See `.env.example` for env variables and `migrations/init.sql` for table schema.