-- Reference pictures for test instruments. Files are not stored; only https URLs.

CREATE TABLE IF NOT EXISTS instrument_images (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  instrument_id bigint NOT NULL REFERENCES test_instruments (id) ON DELETE RESTRICT,
  url text NOT NULL CHECK (url ~* '^https?://'),
  caption text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS instrument_images_instrument_id_idx ON instrument_images (instrument_id);
