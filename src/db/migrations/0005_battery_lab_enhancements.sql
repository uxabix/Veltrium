-- Migration 0005: Battery Lab enhancements
-- Expands battery_models, batteries, and battery_tests with full tracking,
-- measurement conditions, equipment/method, capacity/IR metrics, and baseline selection.

-- 1. Battery models: charge/discharge limits
ALTER TABLE battery_models
  ADD COLUMN IF NOT EXISTS max_charge_voltage_v numeric,
  ADD COLUMN IF NOT EXISTS cutoff_voltage_v numeric,
  ADD COLUMN IF NOT EXISTS max_charge_current_a numeric,
  ADD COLUMN IF NOT EXISTS max_discharge_current_a numeric;

-- Pre-seed useful battery_model specification definitions
INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
VALUES ('bat_nominal_ir', 'Nominal internal resistance', 'number', 'mΩ', NULL, 'battery_model') ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
VALUES ('bat_cycle_life', 'Rated cycle life', 'number', 'cycles', NULL, 'battery_model') ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
VALUES ('bat_pcm', 'Built-in protection (PCM)', 'boolean', NULL, NULL, 'battery_model') ON CONFLICT (code) DO NOTHING;

-- 2. Battery tests: equipment, method, conditions, temperature, capacity & IR details, attachments
ALTER TABLE battery_tests
  ADD COLUMN IF NOT EXISTS equipment text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS method text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS conditions text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS temperature_c numeric,
  ADD COLUMN IF NOT EXISTS energy_wh numeric,
  ADD COLUMN IF NOT EXISTS discharge_current_a numeric,
  ADD COLUMN IF NOT EXISTS starting_voltage_v numeric,
  ADD COLUMN IF NOT EXISTS cutoff_voltage_v numeric,
  ADD COLUMN IF NOT EXISTS duration_minutes numeric,
  ADD COLUMN IF NOT EXISTS attachment_url text CHECK (attachment_url IS NULL OR attachment_url ~* '^https?://'),
  ADD COLUMN IF NOT EXISTS attachment_csv text NOT NULL DEFAULT '';

-- 3. Individual batteries: source, photo, pack/group membership, selectable baseline test
ALTER TABLE batteries
  ADD COLUMN IF NOT EXISTS source text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS photo_url text CHECK (photo_url IS NULL OR photo_url ~* '^https?://'),
  ADD COLUMN IF NOT EXISTS pack_group text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS baseline_test_id bigint REFERENCES battery_tests (id) ON DELETE SET NULL;

-- 4. Update append-only protection trigger to cover all new measurement columns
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
    OR NEW.equipment IS DISTINCT FROM OLD.equipment
    OR NEW.method IS DISTINCT FROM OLD.method
    OR NEW.conditions IS DISTINCT FROM OLD.conditions
    OR NEW.temperature_c IS DISTINCT FROM OLD.temperature_c
    OR NEW.energy_wh IS DISTINCT FROM OLD.energy_wh
    OR NEW.discharge_current_a IS DISTINCT FROM OLD.discharge_current_a
    OR NEW.starting_voltage_v IS DISTINCT FROM OLD.starting_voltage_v
    OR NEW.cutoff_voltage_v IS DISTINCT FROM OLD.cutoff_voltage_v
    OR NEW.duration_minutes IS DISTINCT FROM OLD.duration_minutes
    OR NEW.attachment_url IS DISTINCT FROM OLD.attachment_url
    OR NEW.attachment_csv IS DISTINCT FROM OLD.attachment_csv
  THEN
    RAISE EXCEPTION 'Recorded battery test measurements cannot be changed';
  END IF;

  IF OLD.voided AND NOT NEW.voided THEN
    RAISE EXCEPTION 'A voided battery test cannot be restored';
  END IF;

  RETURN NEW;
END;
$$;
