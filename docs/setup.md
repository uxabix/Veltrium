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
DATABASE_URL=postgres://USER:PASSWORD@localhost:5432/parts_storage
```

Copy `.env.example` to `.env.local`. Restart the app. Migrations run the first time a page opens the database. You can also run `npm run db:migrate`.

## Checks

```bash
npm test
npm run typecheck
```

## Backup and restore

1. Open Settings and download the JSON snapshot.
2. Keep that file outside the application and outside the Cursor host.
3. To bring it back, use Settings, choose JSON snapshot, review the file, confirm, and apply.

Review rolls the transaction back. Apply writes it. Existing battery tests are kept. Stock lines in the snapshot are received again, so they add to the current quantity.

CSV imports:

- Components: `category,manufacturer,manufacturer_part_number,name,description,datasheet_url,lifecycle`
- Stock receipts: `manufacturer_part_number,location,quantity`

## Publish on Cursor

Publishing is not available from the local editor. It requires a paid Cursor plan with cloud agents.

1. Save this project to a Git host Cursor can deploy from (Cursor Origin or GitHub).
2. Start a cloud agent on that repository.
3. Ask it to deploy this repository as an app and to use the Postgres database Cursor provisions.
4. Confirm `DATABASE_URL` is present in that environment. The app reads that variable and applies migrations the first time it opens the database.
5. Publish only after the security checks pass, and choose a private URL unless you intend the lab to be public.

Cursor sign-in then stands in front of the private app. The application does not implement a second account system.

## Known limitations

- One shared dataset for everyone who can open the published app. The Apps documentation does not describe a user id passed into the application.
- No file uploads for datasheets or photos. Store an `https` URL.
- No scheduled export. Download a snapshot yourself.
- Cursor does not document `pg_dump` or point-in-time recovery for Apps databases. On Enterprise, an app that stays unused through the retention window is unpublished and its database cannot be recovered.
- The local PostgreSQL Windows service was not used automatically because this session has no database password.
