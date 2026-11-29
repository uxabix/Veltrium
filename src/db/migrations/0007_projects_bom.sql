-- Project dates, notes, images, optional BOM lines, reservations, and an append-only material log.
-- KiCad import can later fill reference designators, part value, footprint, and the optional flag
-- without changing how stock is reserved or consumed.

ALTER TABLE projects
  ADD COLUMN IF NOT EXISTS notes text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS started_on date,
  ADD COLUMN IF NOT EXISTS due_on date;

ALTER TABLE bom_lines
  ADD COLUMN IF NOT EXISTS optional boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS part_value text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS footprint text NOT NULL DEFAULT '';

CREATE TABLE IF NOT EXISTS project_images (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  project_id bigint NOT NULL REFERENCES projects (id) ON DELETE RESTRICT,
  url text NOT NULL CHECK (url ~* '^https?://'),
  caption text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS project_images_project_id_idx ON project_images (project_id);

CREATE TABLE IF NOT EXISTS project_reservations (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  project_id bigint NOT NULL REFERENCES projects (id) ON DELETE RESTRICT,
  component_id bigint NOT NULL REFERENCES components (id) ON DELETE RESTRICT,
  quantity numeric NOT NULL CHECK (quantity >= 0),
  updated_at timestamptz NOT NULL DEFAULT now(),
  version integer NOT NULL DEFAULT 1 CHECK (version >= 1),
  UNIQUE (project_id, component_id)
);

CREATE INDEX IF NOT EXISTS project_reservations_component_id_idx ON project_reservations (component_id);

CREATE TABLE IF NOT EXISTS project_material_events (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  project_id bigint NOT NULL REFERENCES projects (id) ON DELETE RESTRICT,
  component_id bigint NOT NULL REFERENCES components (id) ON DELETE RESTRICT,
  bom_line_id bigint REFERENCES bom_lines (id) ON DELETE RESTRICT,
  kind text NOT NULL CHECK (kind IN ('allocate', 'release', 'consume')),
  quantity numeric NOT NULL CHECK (quantity > 0),
  location_id bigint REFERENCES storage_locations (id) ON DELETE RESTRICT,
  stock_movement_id bigint REFERENCES stock_movements (id) ON DELETE RESTRICT,
  note text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS project_material_events_project_id_idx ON project_material_events (project_id);
CREATE INDEX IF NOT EXISTS project_material_events_component_id_idx ON project_material_events (component_id);
CREATE INDEX IF NOT EXISTS project_material_events_bom_line_id_idx ON project_material_events (bom_line_id);
CREATE INDEX IF NOT EXISTS project_material_events_location_id_idx ON project_material_events (location_id);
CREATE INDEX IF NOT EXISTS project_material_events_movement_id_idx ON project_material_events (stock_movement_id);

CREATE OR REPLACE FUNCTION reject_project_material_event_mutation()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  RAISE EXCEPTION 'Project material events are historical records and cannot be changed or deleted';
END;
$$;

DROP TRIGGER IF EXISTS project_material_events_append_only ON project_material_events;
CREATE TRIGGER project_material_events_append_only
  BEFORE UPDATE OR DELETE ON project_material_events
  FOR EACH ROW
  EXECUTE FUNCTION reject_project_material_event_mutation();
