# Architecture

Parts lab is one TypeScript Next.js application. Pages render data and submit forms. Validation and transactions live in `src/server`. PostgreSQL is the system of record, described in `src/db/schema.ts` and created by `src/db/migrations`.

Cursor Cloud Agent Apps is the deployment target. Cursor hosts the web process, can provision Postgres, and puts a private app behind Cursor sign-in. This repository does not call Render or Supabase.

## Modules

- Catalog (`src/server/catalog.ts`, `/catalog`) owns categories, component models, specification definitions, and specification search. It does not change quantities.
- Inventory (`src/server/inventory.ts`, `/inventory`) owns locations, quantity lots, individual items, and the movement ledger.
- Battery lab (`src/server/batteries.ts`, `/batteries`) owns battery models, individual cells, and append-only tests.
- Projects (`src/server/projects.ts`, `/projects`) owns projects and BOM lines, and reads on-hand quantities.
- Settings (`src/server/transfer.ts`, `/settings`) owns export, preview, and import.

`src/db` is shared. `src/components` holds navigation and form controls. There is no second API service.

## Identity

Version 1 has no application login. A published private app is gated by Cursor sign-in, and everyone who can open it shares one laboratory. Root records include a nullable `owner_subject` column so a later identity value can be stored without rewriting history.

## Process model

The app is one Node.js web process. Migrations run the first time the server opens the database (`src/db/client.ts`). There is no worker, cron, or file storage. Datasheets are URLs. Backups are files the user downloads.
