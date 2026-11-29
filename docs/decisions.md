# Implementation decisions

## One application, Cursor Apps later

The public Apps documentation says Cursor hosts the app, provisions Postgres when the app needs a database, and authenticates private apps with Cursor sign-in. It does not name the framework or the environment variable. This app is Next.js and reads `DATABASE_URL`. Publishing is done by a cloud agent, not by the local editor.

## Local database when no connection string is set

PostgreSQL 16 and 17 are installed on this machine, but this environment cannot authenticate to the server. When `DATABASE_URL` is empty, the app stores data in a file-backed PostgreSQL engine (`@electric-sql/pglite`) under `.data/pglite`. The same SQL migrations run there and on a server. Tests use an in-memory instance of that engine. Set `DATABASE_URL` to use an installed PostgreSQL server or the database Cursor provisions.

## Drizzle plus checked-in SQL

Drizzle describes tables for queries. The SQL files are what actually create the database, including triggers that application code cannot bypass.

## Typed specification columns

Specification values are not stored in a JSON document. Each value uses `value_number`, `value_text`, or `value_boolean`. A trigger rejects a value that does not match the definition, including enumeration options. That keeps filtering relational. JSON is not used for stock history or test history.

## History is append-only

Stock movements have no update or delete path. Battery test measurements have no update path. Voiding a test sets `voided` and `void_reason` only. Import of a snapshot skips a test that already exists for the same cell, timestamp, and kind, even if the file contains different numbers. Snapshot stock lines are additional receipts, so importing a snapshot into a lab that already holds those parts increases quantity instead of replacing it.

## Quantities

Quantity arithmetic uses scaled integers in `src/server/numeric.ts` so values such as 0.1 and 0.2 do not become binary floating-point results. The database still stores `numeric`.

## No object storage and no scheduler

Datasheets and photos are URLs. Nothing is written to the application disk except the optional local database directory. There is no scheduled backup. The user downloads a JSON snapshot from Settings and keeps that file elsewhere. On an Enterprise Cursor plan, an unpublished app's database cannot be recovered after the retention window, so those downloads matter.

## English only

Interface copy, validation messages, seed examples, schema names, and these documents are English.

## Migrations

Each migration file runs in one database transaction. A failure rolls that file back and leaves it unrecorded, so the next start can try it again. Do not edit a migration that has already been applied.

## Capacity retention

Retention is the latest non-voided capacity divided by the selected baseline, rounded to one decimal percent with decimal arithmetic. Tests taken at a different current, cutoff, or method stay in the history and are marked as not equivalent. Choosing a baseline does not change stored measurements.
