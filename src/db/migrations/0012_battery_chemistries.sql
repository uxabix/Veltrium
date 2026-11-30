-- Named battery chemistries, with notes for voltage and temperature limits.
-- Model rows keep the chemistry as text, the same way a form factor keeps a package name.

CREATE TABLE IF NOT EXISTS battery_chemistries (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name text NOT NULL CHECK (length(btrim(name)) > 0),
  notes text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS battery_chemistries_name_lower_idx ON battery_chemistries (lower(name));

INSERT INTO battery_chemistries (name, notes)
VALUES
  ('NMC', 'Lithium nickel manganese cobalt oxide. Nominal about 3.6-3.7 V. Charge to 4.20 V unless the cell maker says 4.10 or 4.35 V. Typical cutoff 2.50-3.00 V. Charge about 0-45 C. Discharge about -20-60 C. Do not charge below 0 C.'),
  ('NCA', 'Lithium nickel cobalt aluminum oxide. Nominal about 3.6 V. Charge usually 4.20 V. Limits are close to NMC; confirm the datasheet. Often used in high-energy cylindrical cells.'),
  ('LCO', 'Lithium cobalt oxide. Nominal about 3.6-3.7 V. Charge 4.20 V. Common in older consumer cells. Less tolerant of a high charge current than NMC.'),
  ('LMO', 'Lithium manganese oxide. Nominal about 3.7 V. Charge about 4.20 V. Often blended with NMC.'),
  ('LiFePO4', 'Lithium iron phosphate. Nominal 3.20 V. Charge 3.60-3.65 V. Cutoff about 2.50 V. Charge about 0-45 C. Discharge about -20-60 C. A 4.20 V lithium-ion charger will overcharge it.'),
  ('LTO', 'Lithium titanate. Nominal about 2.3-2.4 V. Charge about 2.7-2.8 V. Cutoff about 1.5-1.8 V. Wide temperature range and high cycle life. Not interchangeable with a 3.6 V lithium-ion cell.'),
  ('LiPo', 'Lithium-ion polymer pouch. The active material is usually NMC or LCO; this name describes the case. Confirm the charge voltage. Do not puncture or tightly bend the foil.'),
  ('NiMH', 'Nickel-metal hydride. Nominal 1.20 V per cell. Full about 1.40-1.45 V. End of discharge about 1.00 V. Charge often only from 0-40 C.'),
  ('NiCd', 'Nickel-cadmium. Nominal 1.20 V per cell. End of discharge about 1.00 V. Cadmium is toxic; recycle the cell, do not discard it.'),
  ('Lead-acid', 'Nominal 2.00 V per cell, 12.0 V for six cells. Float about 2.25-2.30 V per cell. Cycle charge about 2.40-2.45 V per cell. Avoid discharge below about 1.75 V per cell. Ventilate while charging.'),
  ('Li-ion', 'Generic lithium-ion when the exact mix is unknown. Assume 3.6-3.7 V nominal and 4.20 V charge until the datasheet says otherwise. Do not apply a LiFePO4 or LTO profile.')
ON CONFLICT (lower(name)) DO NOTHING;

INSERT INTO battery_chemistries (name, notes)
SELECT DISTINCT btrim(chemistry), ''
FROM battery_models
WHERE btrim(chemistry) <> ''
ON CONFLICT (lower(name)) DO NOTHING;
