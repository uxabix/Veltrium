-- Footprints referenced in the lab catalog but missing from the package library (text-only before this).

INSERT INTO package_profiles (kind, name, dimensions, notes)
VALUES
  ('component', 'module', 'varies', 'Pre-built PCB module (sensor, radio, display driver, etc.). Check pinout and logic levels on the specific board.'),
  ('component', 'development board', 'varies', 'MCU or dev board with USB, regulator, and headers. Not a single-chip footprint.'),
  ('component', 'TO-220F', '10.2 mm tab', 'Insulated-tab TO-220. The metal tab is not electrically connected to the die.'),
  ('component', 'LL-34', '3.5 × 1.5 mm', 'Mini MELF / LL glass axial outline, common for 1N4148 class diodes.'),
  ('component', 'SOT-32', '12 × 8 mm typical', 'Through-hole power transistor outline (13003 family, TO-220-like pitch).'),
  ('component', 'DO-203-AB (STD-202)', '20 × 10 mm typical', 'Stud / STD rectifier outline used by 10A10 class diodes (R-6 family).'),
  ('component', 'PDIP-28', '15.24 mm row spacing', 'Plastic DIP-28 (narrow or wide; confirm before a socket).'),
  ('component', 'PDIP-18', '7.62 mm row spacing', 'Plastic DIP-18 (e.g. LM3914).'),
  ('component', 'PDIP-8', '7.62 mm row spacing', 'Plastic DIP-8.'),
  ('component', 'PDIP-16', '7.62 mm row spacing', 'Plastic DIP-16.'),
  ('component', 'SOP-8', '4.9 × 3.9 mm body', 'Small-outline package, 1.27 mm pitch (often labeled SOIC-compatible).'),
  ('component', 'SIP-3', '2.54 mm pitch', 'Single-in-line 3-pin (voltage regulators, TO-92 alternative).'),
  ('component', 'DIP-4', '2.54 mm pitch', 'Through-hole 4-pin outline (optocouplers, etc.).')
ON CONFLICT (kind, name) DO NOTHING;