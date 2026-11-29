-- Named instruments used by battery tests. A test may use more than one.

CREATE TABLE IF NOT EXISTS test_instruments (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name text NOT NULL UNIQUE CHECK (length(btrim(name)) > 0),
  notes text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS battery_test_instruments (
  test_id bigint NOT NULL REFERENCES battery_tests (id) ON DELETE RESTRICT,
  instrument_id bigint NOT NULL REFERENCES test_instruments (id) ON DELETE RESTRICT,
  PRIMARY KEY (test_id, instrument_id)
);

CREATE INDEX IF NOT EXISTS battery_test_instruments_instrument_id_idx
  ON battery_test_instruments (instrument_id);

INSERT INTO test_instruments (name)
SELECT DISTINCT btrim(equipment)
FROM battery_tests
WHERE btrim(equipment) <> ''
ON CONFLICT (name) DO NOTHING;

INSERT INTO battery_test_instruments (test_id, instrument_id)
SELECT test.id, instrument.id
FROM battery_tests AS test
JOIN test_instruments AS instrument ON instrument.name = btrim(test.equipment)
WHERE btrim(test.equipment) <> ''
ON CONFLICT DO NOTHING;

CREATE OR REPLACE FUNCTION reject_battery_test_instrument_mutation()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  RAISE EXCEPTION 'Instruments recorded on a battery test cannot be changed or removed';
END;
$$;

DROP TRIGGER IF EXISTS battery_test_instruments_append_only ON battery_test_instruments;
CREATE TRIGGER battery_test_instruments_append_only
  BEFORE UPDATE OR DELETE ON battery_test_instruments
  FOR EACH ROW
  EXECUTE FUNCTION reject_battery_test_instrument_mutation();
