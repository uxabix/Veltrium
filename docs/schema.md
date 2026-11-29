# Database schema

Primary keys are `bigint generated always as identity`. The application reads them as JavaScript numbers, which is safe for a personal laboratory. Timestamps are `timestamptz`. Measured values and quantities are `numeric`. Mutable rows carry `version` and `updated_at`. A write succeeds only when the stored version still matches the form, so a stale edit does not overwrite a newer one.

Foreign keys are indexed and use `ON DELETE RESTRICT`.

## Catalog

- `component_categories`
- `components` — manufacturer, manufacturer part number, name, description, datasheet URL, lifecycle (`active` or `archived`)
- `attribute_definitions` — code, label, data type (`number`, `text`, `boolean`, `enum`), unit, optional category, subject (`component` or `battery_model`)
- `attribute_enum_options`
- `component_attribute_values` — `value_number`, `value_text`, or `value_boolean`, checked by a trigger against the definition
- `battery_model_attribute_values` — the same shape for battery models

A partial unique index on manufacturer and manufacturer part number applies only when the part number is not blank. Number and text values are indexed with their definition id for filtering.

## Inventory

- `storage_locations` — optional parent, unique name among siblings
- `stock_lots` — one row per component and location, quantity at least zero. Rows cannot be deleted.
- `stock_movements` — append-only `receive`, `consume`, `move`, or `adjust`. Updates and deletes are rejected by a trigger.
- `physical_items` — individually labeled objects that are not batteries

The lot quantity changes in the same transaction as the movement.

## Battery lab

- `battery_models` — manufacturer, model, chemistry, form factor, nominal voltage, nominal capacity
- `batteries` — one cell, with a unique code, status (`stored`, `in_service`, `retired`), location, and acquired date
- `battery_tests` — append-only voltage, internal resistance, capacity, or custom measurement. The recorded numbers, notes, and timestamp cannot change. A test can be marked voided with a reason. Deletes are rejected. Deleting a cell that has tests is rejected by the foreign key.

## Projects

- `projects` — status `planning`, `active`, `completed`, or `archived`
- `bom_lines` — one row per project and component, with a required quantity greater than zero

## Migrations

`schema_migrations` records applied file names. `src/db/migrate.ts` runs each new `.sql` file in order. Do not edit a migration that has already been applied. Add a new file instead. Destructive changes need explicit approval.
