# Architecture

Veltrium is one TypeScript Next.js application. Pages render data and submit forms. Validation and transactions live in `src/server`. PostgreSQL is the system of record, described in `src/db/schema.ts` and created by `src/db/migrations`.

Cursor Cloud Agent Apps is the deployment target. Cursor hosts the web process, can provision Postgres, and puts a private app behind Cursor sign-in. This repository does not call Render or Supabase.

## Modules

- Catalog (`src/server/catalog.ts`, `/catalog`) owns categories, component models, and specification definitions. It does not change quantities. The navigation search is documented in `docs/search.md`.
- Inventory (`src/server/inventory.ts`, `/inventory`) owns locations, quantity lots, individual items, and the movement ledger.
- Battery lab (`src/server/batteries.ts`, `/batteries`) owns battery models, individual cells, and append-only tests. Chemistries (`src/server/chemistries.ts`, `/chemistries`) are a named catalog with notes; a model stores the chemistry name.
- Projects (`src/server/projects.ts`, `/projects`) owns projects, BOM lines, reservations, and consumption. Consumption goes through the inventory movement ledger. Optional BOM lines do not limit the assembly count. Reference designators, value, and footprint are stored so a later KiCad import can fill them without a new stock model.
- Settings (`src/server/transfer.ts`, `/settings`) owns export, a rolled-back preview, and import.

`src/db` is shared. `src/components` holds navigation and form controls. There is no second API service.

## Identity and access

The published app is not anonymous. `src/middleware.ts` runs before every page, server action, and download. Outside localhost it returns 403 until `VELTRIUM_PASSWORD` is set, and then it allows only a session cookie created at `/login`. `getDb()` calls `assertLabAccess()` again, so a database read or write, including the JSON snapshot and CSV exports, does not run for an anonymous request. Localhost with the password unset stays open for development. Publish as private as well, so Cursor sign-in is a second door. `owner_subject` stays unused: Cursor does not pass a user id into the app, and everyone who has the lab password shares one dataset.

Server actions validate input with Zod. Database writes use parameterized queries. Unexpected page errors show a generic message. The server log keeps the underlying error.

## Process model

The app is one Node.js web process. It reads `DATABASE_URL`. When that variable is empty, data is stored in `.data/pglite`. Migrations run inside a transaction the first time the process opens the database (`src/db/client.ts`). A failed migration is rolled back and is not recorded as applied. There is no worker, cron, or file storage. Datasheets and photos are URLs. Backups are files the user downloads.
