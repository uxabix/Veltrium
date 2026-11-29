-- Packs are real groups of cells. Extra photos are URLs, because the host has no file store.

CREATE TABLE IF NOT EXISTS battery_packs (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name text NOT NULL UNIQUE CHECK (length(btrim(name)) > 0),
  notes text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  version integer NOT NULL DEFAULT 1 CHECK (version >= 1)
);

ALTER TABLE batteries
  ADD COLUMN IF NOT EXISTS pack_id bigint REFERENCES battery_packs (id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS batteries_pack_id_idx ON batteries (pack_id);
CREATE INDEX IF NOT EXISTS batteries_baseline_test_id_idx ON batteries (baseline_test_id);

INSERT INTO battery_packs (name)
SELECT DISTINCT btrim(pack_group)
FROM batteries
WHERE btrim(pack_group) <> ''
ON CONFLICT (name) DO NOTHING;

UPDATE batteries AS cell
SET pack_id = pack.id
FROM battery_packs AS pack
WHERE cell.pack_id IS NULL
  AND btrim(cell.pack_group) = pack.name;

CREATE TABLE IF NOT EXISTS battery_photos (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  battery_id bigint NOT NULL REFERENCES batteries (id) ON DELETE RESTRICT,
  url text NOT NULL CHECK (url ~* '^https?://'),
  caption text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS battery_photos_battery_id_idx ON battery_photos (battery_id);

INSERT INTO battery_photos (battery_id, url, caption)
SELECT cell.id, cell.photo_url, 'Primary photo'
FROM batteries AS cell
WHERE cell.photo_url IS NOT NULL
  AND NOT EXISTS (
    SELECT 1
    FROM battery_photos AS photo
    WHERE photo.battery_id = cell.id
      AND photo.url = cell.photo_url
  );
