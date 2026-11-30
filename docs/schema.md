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

- `battery_models` — manufacturer, model, chemistry, form factor, nominal voltage and capacity, maximum charge voltage, cutoff voltage, and charge/discharge current limits. Extra specifications use the attribute tables with subject `battery_model`. Chemistry is the name of a `battery_chemistries` row, stored as text so a deleted catalog entry does not rewrite history.
- `battery_chemistries` — a reusable chemistry name and notes for voltage windows, temperature, and other handling limits. Names are unique ignoring case.
- `battery_packs` — named groups. A cell optionally points at one pack.
- `batteries` — one physical cell, unique code, model, status, location, purchase date, source, pack, and the capacity test chosen as the retention baseline.
- `battery_photos` — https photo URLs and captions. The application does not store image files.
- `battery_tests` — append-only voltage, internal resistance, capacity, or custom measurement, including method, conditions, temperature, and the extra capacity or resistance fields. CSV text and an attachment URL can be stored with the test. Recorded values cannot change. A test can be voided. Deletes are rejected.
- `test_instruments` — named meters and loads. `instrument_images` stores https picture URLs for them. `battery_test_instruments` attaches one or more instruments to a test. Those links cannot be changed after the test is recorded.

## Projects

- `projects` — name, description (`summary`), notes, status (`planning`, `active`, `completed`, `archived`), start date, and due date
- `project_images` — https image URLs. Image files are not stored on the server.
- `bom_lines` — one row per project and component. Quantity required, reference designators, schematic value, footprint, and an optional flag. Value and footprint are the fields a future KiCad BOM import would fill. Optional lines do not limit how many assemblies can be built.
- `project_reservations` — quantity currently reserved for a project. Reservation does not remove parts from a location.
- `project_material_events` — append-only allocate, release, and consume log. A consume row points at the stock movement that reduced on-hand quantity. Consuming also releases any matching reservation so the same parts are not counted twice.

## Migrations

`schema_migrations` records applied file names. `src/db/migrate.ts` runs each new `.sql` file in order. Do not edit a migration that has already been applied. Add a new file instead. Destructive changes need explicit approval.
