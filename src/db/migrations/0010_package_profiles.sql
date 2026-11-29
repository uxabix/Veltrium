-- Named packages and cell formats, with optional size notes and reference images.

CREATE TABLE IF NOT EXISTS package_profiles (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name text NOT NULL CHECK (length(btrim(name)) > 0),
  kind text NOT NULL CHECK (kind IN ('component', 'battery')),
  dimensions text NOT NULL DEFAULT '',
  notes text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (kind, name)
);

CREATE INDEX IF NOT EXISTS package_profiles_kind_idx ON package_profiles (kind);

CREATE TABLE IF NOT EXISTS package_images (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  package_profile_id bigint NOT NULL REFERENCES package_profiles (id) ON DELETE RESTRICT,
  url text NOT NULL CHECK (url ~* '^https?://'),
  caption text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS package_images_profile_id_idx ON package_images (package_profile_id);

INSERT INTO package_profiles (kind, name, dimensions, notes)
VALUES
  ('component', '0201', '0.6 × 0.3 mm', 'Imperial 0201. Easy to lose; needs a fine nozzle.'),
  ('component', '0402', '1.0 × 0.5 mm', 'Imperial 0402.'),
  ('component', '0603', '1.6 × 0.8 mm', 'Imperial 0603. Common hand-solder size.'),
  ('component', '0805', '2.0 × 1.25 mm', 'Imperial 0805.'),
  ('component', '1206', '3.2 × 1.6 mm', 'Imperial 1206.'),
  ('component', '1210', '3.2 × 2.5 mm', 'Imperial 1210.'),
  ('component', '1812', '4.5 × 3.2 mm', 'Imperial 1812.'),
  ('component', '2010', '5.0 × 2.5 mm', 'Imperial 2010.'),
  ('component', '2512', '6.3 × 3.2 mm', 'Imperial 2512. Typical for higher-power chip resistors.'),
  ('component', 'SOT-23', '2.9 × 1.3 mm body', '3-pin. Pinout is not standardized across parts.'),
  ('component', 'SOT-23-5', '2.9 × 1.6 mm body', '5-pin SOT-23.'),
  ('component', 'SOT-23-6', '2.9 × 1.6 mm body', '6-pin SOT-23.'),
  ('component', 'SOT-89', '4.5 × 2.5 mm body', 'Medium-power SMD with a collector/drain tab.'),
  ('component', 'SOT-223', '6.5 × 3.5 mm body', 'Larger tab than SOT-89.'),
  ('component', 'SOT-323', '2.0 × 1.25 mm body', 'Smaller than SOT-23.'),
  ('component', 'SOD-123', '2.7 × 1.6 mm', 'Common diode outline.'),
  ('component', 'SOD-323', '1.7 × 1.25 mm', 'Small diode outline.'),
  ('component', 'SOD-523', '1.2 × 0.8 mm', 'Very small diode outline.'),
  ('component', 'SOIC-8', '4.9 × 3.9 mm body', '1.27 mm pitch.'),
  ('component', 'SOIC-14', '8.7 × 3.9 mm body', '1.27 mm pitch.'),
  ('component', 'SOIC-16', '9.9 × 3.9 mm body', '1.27 mm pitch.'),
  ('component', 'TSSOP-8', '3.0 × 4.4 mm body', '0.65 mm pitch.'),
  ('component', 'TSSOP-14', '5.0 × 4.4 mm body', '0.65 mm pitch.'),
  ('component', 'TSSOP-16', '5.0 × 4.4 mm body', '0.65 mm pitch.'),
  ('component', 'SSOP-20', '7.2 × 5.3 mm body', '0.65 mm pitch.'),
  ('component', 'DIP-8', '9.3 mm row spacing', 'Through-hole, 2.54 mm pitch.'),
  ('component', 'DIP-14', '7.62 mm row spacing', 'Through-hole, 2.54 mm pitch.'),
  ('component', 'DIP-16', '7.62 mm row spacing', 'Through-hole, 2.54 mm pitch.'),
  ('component', 'DIP-28', '15.24 mm wide body is common', 'Confirm wide versus narrow before ordering a socket.'),
  ('component', 'PDIP-14', '7.62 mm row spacing', 'Plastic DIP-14.'),
  ('component', 'TQFP-32', '7 × 7 mm body', '0.8 mm pitch is common; confirm the variant.'),
  ('component', 'TQFP-44', '10 × 10 mm body', '0.8 mm pitch is common.'),
  ('component', 'TQFP-64', '10 × 10 mm or 14 × 14 mm', 'Pitch depends on the body size.'),
  ('component', 'LQFP-48', '7 × 7 mm body', '0.5 mm pitch.'),
  ('component', 'LQFP-64', '10 × 10 mm body', '0.5 mm pitch.'),
  ('component', 'LQFP-100', '14 × 14 mm body', '0.5 mm pitch.'),
  ('component', 'QFN-16', '3 × 3 mm or 4 × 4 mm', 'Exposed pad is usually grounded. Not friendly to hand soldering.'),
  ('component', 'QFN-20', '4 × 4 mm', 'Check the exposed-pad size.'),
  ('component', 'QFN-32', '5 × 5 mm', 'Exposed pad.'),
  ('component', 'QFN-48', '6 × 6 mm or 7 × 7 mm', 'Exposed pad.'),
  ('component', 'DFN-8', '3 × 3 mm', 'No leads, dual flat.'),
  ('component', 'TO-92', '4.6 mm wide body', 'Through-hole. Pin order varies by manufacturer.'),
  ('component', 'TO-220', '10.2 mm tab width', 'Through-hole tab. Insulate the tab if it is live.'),
  ('component', 'TO-220AB', '10.2 × 15 mm body', 'Common MOSFET and regulator outline.'),
  ('component', 'TO-247', '15.8 mm tab width', 'Larger than TO-220.'),
  ('component', 'TO-252', '6.6 mm body', 'DPAK. SMD tab.'),
  ('component', 'TO-263', '10.2 mm body', 'D2PAK. SMD equivalent of TO-220.'),
  ('component', 'HC-49', '11.0 × 4.6 × 3.6 mm typical', 'Through-hole crystal can.'),
  ('component', '3225', '3.2 × 2.5 mm', 'SMD crystal or oscillator.'),
  ('component', '5032', '5.0 × 3.2 mm', 'SMD crystal or oscillator.'),
  ('battery', '18650', '18.3 mm diameter × 65.0 mm', 'Unprotected cells are shorter than cells with a protection PCB.'),
  ('battery', '21700', '21.2 mm diameter × 70.0 mm', 'Larger cousin of the 18650.'),
  ('battery', '26650', '26.3 mm diameter × 65.0 mm', 'Often used for high-capacity LiFePO4 cells.'),
  ('battery', '14500', '14.2 mm diameter × 50.0 mm', 'AA-sized lithium cell. Nominal voltage is not 1.5 V.'),
  ('battery', '16340', '16.3 mm diameter × 34.0 mm', 'CR123A-sized rechargeable cell.'),
  ('battery', '18350', '18.3 mm diameter × 35.0 mm', 'Short 18 mm cell.'),
  ('battery', '20700', '20.3 mm diameter × 70.0 mm', ''),
  ('battery', '32650', '32.2 mm diameter × 65.0 mm', ''),
  ('battery', 'AA', '14.5 mm diameter × 50.5 mm', 'Primary or NiMH. Do not assume lithium-ion voltage.'),
  ('battery', 'AAA', '10.5 mm diameter × 44.5 mm', ''),
  ('battery', 'AAAA', '8.3 mm diameter × 42.5 mm', ''),
  ('battery', 'C', '26.2 mm diameter × 50 mm', ''),
  ('battery', 'D', '34.2 mm diameter × 61.5 mm', ''),
  ('battery', '9V', '48.5 × 26.5 × 17.5 mm', 'PP3 snap connector.'),
  ('battery', 'CR2032', '20.0 mm diameter × 3.2 mm', '3 V lithium coin cell.'),
  ('battery', 'CR2025', '20.0 mm diameter × 2.5 mm', ''),
  ('battery', 'CR2016', '20.0 mm diameter × 1.6 mm', ''),
  ('battery', 'CR123A', '17.0 mm diameter × 34.5 mm', 'Primary lithium. A 16340 rechargeable cell is a similar size.'),
  ('battery', 'pouch', 'Varies by capacity', 'Soft case. Do not puncture or tightly bend the foil.'),
  ('battery', 'prismatic', 'Varies by manufacturer', 'Hard flat case with terminals on one edge.')
ON CONFLICT (kind, name) DO NOTHING;

UPDATE attribute_definitions
SET data_type = 'text'
WHERE code = 'package' AND data_type = 'enum';
