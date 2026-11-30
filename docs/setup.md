# Setup

## Requirements

- Node.js 18.18 or newer. This machine currently has Node.js 18.16.1. Next.js prints an engine warning and may still run. Install a current Node.js 20 or 22 release if the dev server refuses to start.
- npm.

## Local application

```bash
npm install
npm run dev
```

Open http://localhost:3000. On a first launch with an empty database, the app applies `src/db/migrations/0001_init.sql` and inserts a few example parts, one example cell, and one example project. Example names start with "Example".

Data is stored in `.data/pglite` until you set a connection string.

## Your own PostgreSQL

Create an empty database, then set:

```bash
DATABASE_URL=postgres://USER:PASSWORD@localhost:5432/veltrium
```

Copy `.env.example` to `.env.local`. Restart the app. Migrations run the first time a page opens the database. You can also run `npm run db:migrate`.

## Checks

```bash
npm test
npm run typecheck
```

## Backup and restore

1. Open Settings and download the JSON snapshot. Also download the CSV files if you want a spreadsheet copy.
2. Keep those files outside the application and outside the Cursor host.
3. To bring a snapshot back, open Settings, choose JSON snapshot, review the file, confirm, and apply.

Review runs the import inside a transaction and rolls it back. Apply writes it. Existing battery tests with the same cell, time, and kind are kept and are not overwritten. Stock lines in a snapshot are extra receipts, so applying a snapshot onto a lab that already holds those parts increases quantity. It is a merge, not a replacement of the database. Project reservations and the material log are not inside the snapshot. Download a fresh snapshot after reservations or consumption if you need a new copy of the catalog and current balances.

CSV imports:

- Components: `category,manufacturer,manufacturer_part_number,name,description,datasheet_url,lifecycle`
- Stock receipts: `manufacturer_part_number,location,quantity`

## Publish on Cursor

Publishing is not available from the local editor. It requires a paid Cursor plan with cloud agents.

1. Save this project to a Git host Cursor can deploy from (Cursor Origin or GitHub).
2. Start a cloud agent on that repository.
3. Ask it to deploy this repository as an app and to use the Postgres database Cursor provisions.
4. Confirm `DATABASE_URL` is present in that environment. The app reads that variable and applies migrations the first time the process opens the database. Do not commit `.env` or `.env.local`.
5. Set the secret `VELTRIUM_PASSWORD` in the app's secrets. Without it, every host except localhost answers 403, including pages, server actions, and `/export/snapshot`.
6. Publish only after the security checks pass. Keep the app private (people you invite, or the team). A public link does not require Cursor sign-in. The lab password still blocks an anonymous visitor, but private visibility is the setting this app is built for.

Cursor sign-in then stands in front of a private app. The lab password is the check inside the application. It is one shared password, not an account per person.

## Known limitations

- One shared dataset for everyone who knows the lab password. The Apps documentation does not describe a user id passed into the application.
- No file uploads for datasheets or photos. Store an `https` URL.
- No scheduled export. Download a snapshot yourself.
- A JSON restore merges data. It does not rebuild reservations, the material log, or prior stock movements.
- Specification search loads the values for the chosen attribute and filters them in the application. That is appropriate for a personal catalog, not for a very large shared parts database.
- Cursor does not document `pg_dump` or point-in-time recovery for Apps databases. On Enterprise, an app that stays unused through the retention window is unpublished and its database cannot be recovered.
- The local PostgreSQL Windows service was not used automatically because this session has no database password. Set `DATABASE_URL` to use it.
