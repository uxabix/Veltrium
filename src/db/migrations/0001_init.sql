-- Initial schema for the electronics inventory and testing lab.
-- Historical measurements and stock movements are append-only.

CREATE TABLE component_categories (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name text NOT NULL UNIQUE,
  description text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  version integer NOT NULL DEFAULT 1 CHECK (version >= 1)
);

CREATE TABLE components (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  category_id bigint REFERENCES component_categories (id) ON DELETE RESTRICT,
  manufacturer text NOT NULL DEFAULT '',
  manufacturer_part_number text NOT NULL DEFAULT '',
  name text NOT NULL CHECK (length(btrim(name)) > 0),
  description text NOT NULL DEFAULT '',
  datasheet_url text,
  lifecycle text NOT NULL DEFAULT 'active' CHECK (lifecycle IN ('active', 'archived')),
  owner_subject text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  version integer NOT NULL DEFAULT 1 CHECK (version >= 1),
  CONSTRAINT components_datasheet_url_check CHECK (
    datasheet_url IS NULL OR datasheet_url ~* '^https?://'
  )
);

CREATE INDEX components_category_id_idx ON components (category_id);
CREATE UNIQUE INDEX components_manufacturer_mpn_unique
  ON components (lower(manufacturer), lower(manufacturer_part_number))
  WHERE manufacturer_part_number <> '';

CREATE TABLE attribute_definitions (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  code text NOT NULL UNIQUE CHECK (code ~ '^[a-z][a-z0-9_]*$'),
  label text NOT NULL CHECK (length(btrim(label)) > 0),
  data_type text NOT NULL CHECK (data_type IN ('number', 'text', 'boolean', 'enum')),
  unit text,
  category_id bigint REFERENCES component_categories (id) ON DELETE RESTRICT,
  subject text NOT NULL DEFAULT 'component' CHECK (subject IN ('component', 'battery_model')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  version integer NOT NULL DEFAULT 1 CHECK (version >= 1)
);

CREATE INDEX attribute_definitions_category_id_idx ON attribute_definitions (category_id);

CREATE TABLE attribute_enum_options (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  attribute_definition_id bigint NOT NULL REFERENCES attribute_definitions (id) ON DELETE RESTRICT,
  value text NOT NULL CHECK (length(btrim(value)) > 0),
  sort_order integer NOT NULL DEFAULT 0,
  UNIQUE (attribute_definition_id, value)
);

CREATE INDEX attribute_enum_options_definition_idx
  ON attribute_enum_options (attribute_definition_id);

CREATE TABLE component_attribute_values (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  component_id bigint NOT NULL REFERENCES components (id) ON DELETE RESTRICT,
  attribute_definition_id bigint NOT NULL REFERENCES attribute_definitions (id) ON DELETE RESTRICT,
  value_number numeric,
  value_text text,
  value_boolean boolean,
  UNIQUE (component_id, attribute_definition_id)
);

CREATE INDEX component_attribute_values_component_idx
  ON component_attribute_values (component_id);
CREATE INDEX component_attribute_values_definition_idx
  ON component_attribute_values (attribute_definition_id);
CREATE INDEX component_attribute_values_number_idx
  ON component_attribute_values (attribute_definition_id, value_number);
CREATE INDEX component_attribute_values_text_idx
  ON component_attribute_values (attribute_definition_id, value_text);

CREATE TABLE storage_locations (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  parent_id bigint REFERENCES storage_locations (id) ON DELETE RESTRICT,
  name text NOT NULL CHECK (length(btrim(name)) > 0),
  description text NOT NULL DEFAULT '',
  owner_subject text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  version integer NOT NULL DEFAULT 1 CHECK (version >= 1)
);

CREATE INDEX storage_locations_parent_id_idx ON storage_locations (parent_id);
CREATE UNIQUE INDEX storage_locations_root_name_unique
  ON storage_locations (name)
  WHERE parent_id IS NULL;
CREATE UNIQUE INDEX storage_locations_child_name_unique
  ON storage_locations (parent_id, name)
  WHERE parent_id IS NOT NULL;

CREATE TABLE stock_lots (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  component_id bigint NOT NULL REFERENCES components (id) ON DELETE RESTRICT,
  location_id bigint NOT NULL REFERENCES storage_locations (id) ON DELETE RESTRICT,
  quantity numeric NOT NULL CHECK (quantity >= 0),
  minimum_quantity numeric NOT NULL DEFAULT 0 CHECK (minimum_quantity >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  version integer NOT NULL DEFAULT 1 CHECK (version >= 1),
  UNIQUE (component_id, location_id)
);

CREATE INDEX stock_lots_component_id_idx ON stock_lots (component_id);
CREATE INDEX stock_lots_location_id_idx ON stock_lots (location_id);

CREATE TABLE stock_movements (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  kind text NOT NULL CHECK (kind IN ('receive', 'consume', 'move', 'adjust')),
  component_id bigint NOT NULL REFERENCES components (id) ON DELETE RESTRICT,
  from_location_id bigint REFERENCES storage_locations (id) ON DELETE RESTRICT,
  to_location_id bigint REFERENCES storage_locations (id) ON DELETE RESTRICT,
  quantity numeric NOT NULL CHECK (quantity <> 0),
  note text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT stock_movements_locations_check CHECK (
    (kind = 'receive' AND from_location_id IS NULL AND to_location_id IS NOT NULL)
    OR (kind = 'consume' AND from_location_id IS NOT NULL AND to_location_id IS NULL)
    OR (kind = 'move' AND from_location_id IS NOT NULL AND to_location_id IS NOT NULL AND from_location_id <> to_location_id)
    OR (kind = 'adjust' AND from_location_id IS NULL AND to_location_id IS NOT NULL)
  )
);

CREATE INDEX stock_movements_component_id_idx ON stock_movements (component_id);
CREATE INDEX stock_movements_from_location_id_idx ON stock_movements (from_location_id);
CREATE INDEX stock_movements_to_location_id_idx ON stock_movements (to_location_id);
CREATE INDEX stock_movements_created_at_idx ON stock_movements (created_at);

CREATE TABLE physical_items (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  component_id bigint REFERENCES components (id) ON DELETE RESTRICT,
  location_id bigint REFERENCES storage_locations (id) ON DELETE RESTRICT,
  label text NOT NULL CHECK (length(btrim(label)) > 0),
  serial_number text,
  notes text NOT NULL DEFAULT '',
  lifecycle text NOT NULL DEFAULT 'active' CHECK (lifecycle IN ('active', 'archived')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  version integer NOT NULL DEFAULT 1 CHECK (version >= 1)
);

CREATE INDEX physical_items_component_id_idx ON physical_items (component_id);
CREATE INDEX physical_items_location_id_idx ON physical_items (location_id);

CREATE TABLE battery_models (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  manufacturer text NOT NULL DEFAULT '',
  model text NOT NULL CHECK (length(btrim(model)) > 0),
  chemistry text NOT NULL DEFAULT '',
  form_factor text NOT NULL DEFAULT '',
  nominal_voltage_v numeric CHECK (nominal_voltage_v IS NULL OR nominal_voltage_v >= 0),
  nominal_capacity_mah numeric CHECK (nominal_capacity_mah IS NULL OR nominal_capacity_mah >= 0),
  notes text NOT NULL DEFAULT '',
  lifecycle text NOT NULL DEFAULT 'active' CHECK (lifecycle IN ('active', 'archived')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  version integer NOT NULL DEFAULT 1 CHECK (version >= 1)
);

CREATE TABLE battery_model_attribute_values (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  battery_model_id bigint NOT NULL REFERENCES battery_models (id) ON DELETE RESTRICT,
  attribute_definition_id bigint NOT NULL REFERENCES attribute_definitions (id) ON DELETE RESTRICT,
  value_number numeric,
  value_text text,
  value_boolean boolean,
  UNIQUE (battery_model_id, attribute_definition_id)
);

CREATE INDEX battery_model_attribute_values_model_idx
  ON battery_model_attribute_values (battery_model_id);
CREATE INDEX battery_model_attribute_values_definition_idx
  ON battery_model_attribute_values (attribute_definition_id);

CREATE TABLE batteries (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  battery_model_id bigint NOT NULL REFERENCES battery_models (id) ON DELETE RESTRICT,
  location_id bigint REFERENCES storage_locations (id) ON DELETE RESTRICT,
  code text NOT NULL UNIQUE CHECK (length(btrim(code)) > 0),
  status text NOT NULL DEFAULT 'stored' CHECK (status IN ('stored', 'in_service', 'retired')),
  acquired_on date,
  notes text NOT NULL DEFAULT '',
  owner_subject text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  version integer NOT NULL DEFAULT 1 CHECK (version >= 1)
);

CREATE INDEX batteries_model_id_idx ON batteries (battery_model_id);
CREATE INDEX batteries_location_id_idx ON batteries (location_id);

CREATE TABLE battery_tests (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  battery_id bigint NOT NULL REFERENCES batteries (id) ON DELETE RESTRICT,
  tested_at timestamptz NOT NULL,
  kind text NOT NULL CHECK (kind IN ('voltage', 'internal_resistance', 'capacity', 'custom')),
  voltage_v numeric,
  internal_resistance_mohm numeric,
  capacity_mah numeric,
  custom_label text,
  custom_value numeric,
  custom_unit text,
  notes text NOT NULL DEFAULT '',
  voided boolean NOT NULL DEFAULT false,
  void_reason text,
  recorded_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT battery_tests_void_reason_check CHECK (
    (voided = false AND void_reason IS NULL)
    OR (voided = true AND void_reason IS NOT NULL AND length(btrim(void_reason)) > 0)
  ),
  CONSTRAINT battery_tests_kind_values_check CHECK (
    (kind = 'voltage' AND voltage_v IS NOT NULL)
    OR (kind = 'internal_resistance' AND internal_resistance_mohm IS NOT NULL)
    OR (kind = 'capacity' AND capacity_mah IS NOT NULL)
    OR (kind = 'custom' AND custom_label IS NOT NULL AND length(btrim(custom_label)) > 0 AND custom_value IS NOT NULL)
  )
);

CREATE INDEX battery_tests_battery_id_idx ON battery_tests (battery_id);
CREATE INDEX battery_tests_tested_at_idx ON battery_tests (tested_at);

CREATE TABLE projects (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name text NOT NULL CHECK (length(btrim(name)) > 0),
  summary text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'planning' CHECK (status IN ('planning', 'active', 'completed', 'archived')),
  owner_subject text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  version integer NOT NULL DEFAULT 1 CHECK (version >= 1)
);

CREATE TABLE bom_lines (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  project_id bigint NOT NULL REFERENCES projects (id) ON DELETE RESTRICT,
  component_id bigint NOT NULL REFERENCES components (id) ON DELETE RESTRICT,
  quantity_required numeric NOT NULL CHECK (quantity_required > 0),
  reference_designators text NOT NULL DEFAULT '',
  notes text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  version integer NOT NULL DEFAULT 1 CHECK (version >= 1),
  UNIQUE (project_id, component_id)
);

CREATE INDEX bom_lines_project_id_idx ON bom_lines (project_id);
CREATE INDEX bom_lines_component_id_idx ON bom_lines (component_id);

CREATE OR REPLACE FUNCTION reject_stock_movement_mutation()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  RAISE EXCEPTION 'Stock movements are historical records and cannot be changed or deleted';
END;
$$;

CREATE TRIGGER stock_movements_append_only
  BEFORE UPDATE OR DELETE ON stock_movements
  FOR EACH ROW
  EXECUTE FUNCTION reject_stock_movement_mutation();

CREATE OR REPLACE FUNCTION reject_stock_lot_delete()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  RAISE EXCEPTION 'Stock lots cannot be deleted. Consume or adjust the quantity instead.';
END;
$$;

CREATE TRIGGER stock_lots_no_delete
  BEFORE DELETE ON stock_lots
  FOR EACH ROW
  EXECUTE FUNCTION reject_stock_lot_delete();

CREATE OR REPLACE FUNCTION protect_battery_test()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'Battery test records cannot be deleted';
  END IF;

  IF NEW.battery_id IS DISTINCT FROM OLD.battery_id
    OR NEW.tested_at IS DISTINCT FROM OLD.tested_at
    OR NEW.kind IS DISTINCT FROM OLD.kind
    OR NEW.voltage_v IS DISTINCT FROM OLD.voltage_v
    OR NEW.internal_resistance_mohm IS DISTINCT FROM OLD.internal_resistance_mohm
    OR NEW.capacity_mah IS DISTINCT FROM OLD.capacity_mah
    OR NEW.custom_label IS DISTINCT FROM OLD.custom_label
    OR NEW.custom_value IS DISTINCT FROM OLD.custom_value
    OR NEW.custom_unit IS DISTINCT FROM OLD.custom_unit
    OR NEW.notes IS DISTINCT FROM OLD.notes
    OR NEW.recorded_at IS DISTINCT FROM OLD.recorded_at
  THEN
    RAISE EXCEPTION 'Recorded battery test measurements cannot be changed';
  END IF;

  IF OLD.voided AND NOT NEW.voided THEN
    RAISE EXCEPTION 'A voided battery test cannot be restored';
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER battery_tests_protect
  BEFORE UPDATE OR DELETE ON battery_tests
  FOR EACH ROW
  EXECUTE FUNCTION protect_battery_test();

CREATE OR REPLACE FUNCTION assert_attribute_value_shape()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  def_type text;
  def_subject text;
  expected_subject text;
BEGIN
  SELECT data_type, subject
    INTO def_type, def_subject
  FROM attribute_definitions
  WHERE id = NEW.attribute_definition_id;

  IF def_type IS NULL THEN
    RAISE EXCEPTION 'Unknown attribute definition';
  END IF;

  expected_subject := CASE
    WHEN TG_TABLE_NAME = 'battery_model_attribute_values' THEN 'battery_model'
    ELSE 'component'
  END;

  IF def_subject <> expected_subject THEN
    RAISE EXCEPTION 'Attribute definition subject does not match this record';
  END IF;

  IF def_type = 'number' THEN
    IF NEW.value_number IS NULL OR NEW.value_text IS NOT NULL OR NEW.value_boolean IS NOT NULL THEN
      RAISE EXCEPTION 'Number attributes require only a numeric value';
    END IF;
  ELSIF def_type = 'text' OR def_type = 'enum' THEN
    IF NEW.value_text IS NULL OR length(btrim(NEW.value_text)) = 0
      OR NEW.value_number IS NOT NULL OR NEW.value_boolean IS NOT NULL THEN
      RAISE EXCEPTION 'Text attributes require only a text value';
    END IF;
    IF def_type = 'enum' AND NOT EXISTS (
      SELECT 1
      FROM attribute_enum_options option_row
      WHERE option_row.attribute_definition_id = NEW.attribute_definition_id
        AND option_row.value = NEW.value_text
    ) THEN
      RAISE EXCEPTION 'Value is not an allowed option for this attribute';
    END IF;
  ELSIF def_type = 'boolean' THEN
    IF NEW.value_boolean IS NULL OR NEW.value_number IS NOT NULL OR NEW.value_text IS NOT NULL THEN
      RAISE EXCEPTION 'Boolean attributes require only a boolean value';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER component_attribute_values_shape
  BEFORE INSERT OR UPDATE ON component_attribute_values
  FOR EACH ROW
  EXECUTE FUNCTION assert_attribute_value_shape();

CREATE TRIGGER battery_model_attribute_values_shape
  BEFORE INSERT OR UPDATE ON battery_model_attribute_values
  FOR EACH ROW
  EXECUTE FUNCTION assert_attribute_value_shape();
