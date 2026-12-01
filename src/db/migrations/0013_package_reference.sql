-- Fill missing popular outlines, complete size notes, and attach real reference photos.
-- Photos are Wikimedia Commons files. A shared photo is labeled as the outline family, not a unique drawing of every pin count.

INSERT INTO package_profiles (kind, name, dimensions, notes)
VALUES
  ('component', '01005', '0.4 × 0.2 mm', 'Imperial 01005. Smaller than 0201 and rarely hand-soldered.'),
  ('component', 'SMA (DO-214AC)', '4.4 × 2.6 × 2.1 mm typical', 'Surface-mount diode. About 1 A class parts.'),
  ('component', 'SMB (DO-214AA)', '4.6 × 3.6 × 2.4 mm typical', 'Larger than SMA. Common for 1–3 A diodes.'),
  ('component', 'SMC (DO-214AB)', '7.1 × 6.2 × 2.4 mm typical', 'Largest of the SMA/SMB/SMC diode outlines.'),
  ('component', 'DO-35', '3.5 mm long × 1.7 mm diameter body', 'Small glass axial diode. Leads add to the overall length.'),
  ('component', 'DO-41', '5.2 mm long × 2.7 mm diameter body', 'Axial rectifier outline. Confirm the lead diameter before bending.'),
  ('component', 'MiniMELF', '3.6 mm long × 1.5 mm diameter', 'SOD-80 style cylindrical diode or resistor.'),
  ('component', 'MELF', '5.0 mm long × 2.2 mm diameter', 'Cylindrical surface-mount body. It can roll while soldering.'),
  ('component', 'MSOP-8', '3.0 × 3.0 mm body', '0.65 mm pitch. Smaller than SOIC-8.'),
  ('component', 'MSOP-10', '3.0 × 3.0 mm body', '0.50 mm pitch is common. Confirm the pin pitch.'),
  ('component', 'SOT-363', '2.0 × 1.25 mm body', 'Six-pin SC-70. Two transistors often share this outline.'),
  ('component', 'SOT-666', '1.6 × 1.6 mm body', 'Six-pin outline smaller than SOT-363.'),
  ('component', 'SSOP-16', '4.9 × 3.9 mm body', '0.635 mm pitch is common. Shrink small-outline package.'),
  ('component', 'HTSSOP-16', '5.0 × 4.4 mm body', 'TSSOP with an exposed thermal pad. The pad is often electrically live.'),
  ('component', 'SOIC-28', '17.9 × 7.5 mm body', 'Wide SOIC, 1.27 mm pitch. Narrow 7.5 mm and wide 10.3 mm bodies both exist.'),
  ('component', 'DIP-20', '25.4 mm long, 7.62 mm row spacing', 'Through-hole, 2.54 mm pitch.'),
  ('component', 'DIP-24', '7.62 mm or 15.24 mm row spacing', 'Confirm narrow versus wide before ordering a socket.'),
  ('component', 'DIP-40', '52.3 mm long, 15.24 mm row spacing', 'Through-hole, 2.54 mm pitch.'),
  ('component', 'PLCC-28', '11.5 × 11.5 mm', 'J-leads. Needs a socket or hot-air rework.'),
  ('component', 'PLCC-44', '16.6 × 16.6 mm', 'J-leads on four sides.'),
  ('component', 'PLCC-68', '24.2 × 24.2 mm', 'J-leads. Common for older programmable logic.'),
  ('component', 'QFN-24', '4 × 4 mm', 'No leads, exposed pad. Pad size varies.'),
  ('component', 'QFN-64', '9 × 9 mm', 'Exposed pad. Confirm the exact body; 9 × 9 mm is common.'),
  ('component', 'TQFP-100', '14 × 14 mm body', '0.5 mm pitch is common.'),
  ('component', 'LQFP-144', '20 × 20 mm body', '0.5 mm pitch.'),
  ('component', 'WSON-8', '6 × 5 mm typical', 'No leads, exposed pad. 8 × 6 mm also exists; read the datasheet.'),
  ('component', 'TO-126', '8.0 × 11.0 mm body', 'Flat through-hole tab, smaller than TO-220.'),
  ('component', 'TO-18', '5.6 mm can diameter', 'Metal can, usually three leads.'),
  ('battery', '10440', '10.3 mm diameter × 44.0 mm', 'AAA-sized lithium-ion cell. Nominal voltage is not 1.5 V.'),
  ('battery', '14250', '14.2 mm diameter × 25.0 mm', 'Half-AA lithium cell.'),
  ('battery', '18500', '18.3 mm diameter × 50.0 mm', '18 mm cell, shorter than an 18650.'),
  ('battery', '32700', '32.2 mm diameter × 70.5 mm', 'Large cylindrical cell, often LiFePO4.'),
  ('battery', 'CR2', '15.6 mm diameter × 27.0 mm', 'Primary lithium camera cell, usually 3 V.'),
  ('battery', 'CR1220', '12.5 mm diameter × 2.0 mm', '3 V lithium coin cell.'),
  ('battery', 'CR1225', '12.5 mm diameter × 2.5 mm', '3 V lithium coin cell.'),
  ('battery', 'CR1616', '16.0 mm diameter × 1.6 mm', '3 V lithium coin cell.'),
  ('battery', 'CR1620', '16.0 mm diameter × 2.0 mm', '3 V lithium coin cell.'),
  ('battery', 'CR1632', '16.0 mm diameter × 3.2 mm', '3 V lithium coin cell.'),
  ('battery', 'CR2430', '24.5 mm diameter × 3.0 mm', '3 V lithium coin cell.'),
  ('battery', 'CR2450', '24.5 mm diameter × 5.0 mm', '3 V lithium coin cell. Thicker than CR2430.'),
  ('battery', 'CR2477', '24.5 mm diameter × 7.7 mm', '3 V lithium coin cell. Thickest common 24 mm coin.'),
  ('battery', 'LR44', '11.6 mm diameter × 5.4 mm', 'Alkaline button cell, also sold as AG13. Nominal 1.5 V.'),
  ('battery', 'SR626', '6.8 mm diameter × 2.6 mm', 'Silver-oxide watch cell, nominal 1.55 V.'),
  ('battery', 'A23', '10.3 mm diameter × 28.5 mm', '12 V alkaline stack used in key fobs. Not a single lithium cell.'),
  ('battery', 'N', '12.0 mm diameter × 30.2 mm', 'Also called LR1. Alkaline, nominal 1.5 V.'),
  ('battery', 'Sub-C', '22.2 mm diameter × 42.9 mm', 'Shorter than a C cell. Common in NiMH tool packs.')
ON CONFLICT (kind, name) DO NOTHING;

UPDATE package_profiles SET notes = 'Primary or NiMH. Nominal voltage is 1.5 V or 1.2 V, not a lithium-ion voltage.'
WHERE kind = 'battery' AND name = 'AAA' AND notes = '';
UPDATE package_profiles SET notes = 'Smaller than AAA. Used in styluses and some remotes.'
WHERE kind = 'battery' AND name = 'AAAA' AND notes = '';
UPDATE package_profiles SET notes = 'IEC R14. Primary or NiMH. Do not substitute a 26650 without checking the holder.'
WHERE kind = 'battery' AND name = 'C' AND notes = '';
UPDATE package_profiles SET notes = 'IEC R20. Primary or NiMH.'
WHERE kind = 'battery' AND name = 'D' AND notes = '';
UPDATE package_profiles SET notes = '3 V lithium coin cell, thinner than CR2032.'
WHERE kind = 'battery' AND name = 'CR2025' AND notes = '';
UPDATE package_profiles SET notes = '3 V lithium coin cell, the thinnest common 20 mm coin.'
WHERE kind = 'battery' AND name = 'CR2016' AND notes = '';
UPDATE package_profiles SET notes = 'Between 18650 and 21700 in diameter. Less common than either.'
WHERE kind = 'battery' AND name = '20700' AND notes = '';
UPDATE package_profiles SET notes = 'Wider than a 26650. Often a high-capacity LiFePO4 cell.'
WHERE kind = 'battery' AND name = '32650' AND notes = '';

INSERT INTO package_images (package_profile_id, url, caption)
SELECT profile.id, image.url, image.caption
FROM package_profiles AS profile
JOIN (
  VALUES
    ('component', '0603', 'https://upload.wikimedia.org/wikipedia/commons/7/7f/390_ohm_SMD_0603_resistor.jpg', '0603 chip resistor'),
    ('component', 'SOD-123', 'https://upload.wikimedia.org/wikipedia/commons/c/cc/SOD-123_500_mA_Schottky_diode.jpg', 'SOD-123 diode'),
    ('component', 'SOT-89', 'https://upload.wikimedia.org/wikipedia/commons/a/a3/SOT89_BOKORYS_K_NAHR%C3%A1T%C3%AD.png', 'SOT-89 outline'),
    ('component', 'SOT-223', 'https://upload.wikimedia.org/wikipedia/commons/8/80/SOT_223-5_voln%C3%BD_pohled.png', 'SOT-223 family outline'),
    ('component', 'HC-49', 'https://upload.wikimedia.org/wikipedia/commons/7/78/Crystal_oscillator_4MHz.jpg', 'HC-49 crystal can'),
    ('component', 'DIP-8', 'https://upload.wikimedia.org/wikipedia/commons/d/d1/DIP-8_BIOS_chip.jpg', 'DIP-8 integrated circuit'),
    ('component', 'DIP-14', 'https://upload.wikimedia.org/wikipedia/commons/d/d1/DIP-8_BIOS_chip.jpg', 'Dual in-line package, shown as DIP-8'),
    ('component', 'DIP-16', 'https://upload.wikimedia.org/wikipedia/commons/d/d1/DIP-8_BIOS_chip.jpg', 'Dual in-line package, shown as DIP-8'),
    ('component', 'DIP-20', 'https://upload.wikimedia.org/wikipedia/commons/d/d1/DIP-8_BIOS_chip.jpg', 'Dual in-line package, shown as DIP-8'),
    ('component', 'DIP-24', 'https://upload.wikimedia.org/wikipedia/commons/d/d1/DIP-8_BIOS_chip.jpg', 'Dual in-line package, shown as DIP-8'),
    ('component', 'DIP-28', 'https://upload.wikimedia.org/wikipedia/commons/d/d1/DIP-8_BIOS_chip.jpg', 'Dual in-line package, shown as DIP-8'),
    ('component', 'DIP-40', 'https://upload.wikimedia.org/wikipedia/commons/d/d1/DIP-8_BIOS_chip.jpg', 'Dual in-line package, shown as DIP-8'),
    ('component', 'PDIP-14', 'https://upload.wikimedia.org/wikipedia/commons/d/d1/DIP-8_BIOS_chip.jpg', 'Plastic dual in-line package, shown as DIP-8'),
    ('component', 'QFN-16', 'https://upload.wikimedia.org/wikipedia/commons/0/03/Silicon_Labs_CP2102.png', 'QFN example, a CP2102'),
    ('component', 'QFN-20', 'https://upload.wikimedia.org/wikipedia/commons/0/03/Silicon_Labs_CP2102.png', 'QFN example, a CP2102'),
    ('component', 'QFN-24', 'https://upload.wikimedia.org/wikipedia/commons/0/03/Silicon_Labs_CP2102.png', 'QFN example, a CP2102'),
    ('component', 'QFN-32', 'https://upload.wikimedia.org/wikipedia/commons/0/03/Silicon_Labs_CP2102.png', 'QFN example, a CP2102'),
    ('component', 'QFN-48', 'https://upload.wikimedia.org/wikipedia/commons/0/03/Silicon_Labs_CP2102.png', 'QFN example, a CP2102'),
    ('component', 'QFN-64', 'https://upload.wikimedia.org/wikipedia/commons/0/03/Silicon_Labs_CP2102.png', 'QFN example, a CP2102'),
    ('component', 'DFN-8', 'https://upload.wikimedia.org/wikipedia/commons/0/03/Silicon_Labs_CP2102.png', 'No-lead package example, a QFN CP2102'),
    ('component', 'WSON-8', 'https://upload.wikimedia.org/wikipedia/commons/0/03/Silicon_Labs_CP2102.png', 'No-lead package example, a QFN CP2102'),
    ('battery', '18650', 'https://upload.wikimedia.org/wikipedia/commons/d/d4/Batteries_2170_18650.png', '18650 next to a 21700'),
    ('battery', '21700', 'https://upload.wikimedia.org/wikipedia/commons/d/d4/Batteries_2170_18650.png', '21700 next to an 18650'),
    ('battery', '20700', 'https://upload.wikimedia.org/wikipedia/commons/d/d4/Batteries_2170_18650.png', 'Cylindrical lithium cells of the 18650 and 21700 sizes'),
    ('battery', 'AA', 'https://upload.wikimedia.org/wikipedia/commons/c/c8/AA_VARTA_battery-side_PNr%C2%B00782.jpg', 'AA alkaline cell'),
    ('battery', '14500', 'https://upload.wikimedia.org/wikipedia/commons/c/c8/AA_VARTA_battery-side_PNr%C2%B00782.jpg', 'AA-sized cell, shown as an alkaline AA'),
    ('battery', 'AAA', 'https://upload.wikimedia.org/wikipedia/commons/4/45/AAA_Alkaline_IMGP6972_wp.jpg', 'AAA alkaline cell'),
    ('battery', '10440', 'https://upload.wikimedia.org/wikipedia/commons/4/45/AAA_Alkaline_IMGP6972_wp.jpg', 'AAA-sized cell, shown as an alkaline AAA'),
    ('battery', 'C', 'https://upload.wikimedia.org/wikipedia/commons/0/02/BateriaR14.jpg', 'C cell, IEC R14'),
    ('battery', 'D', 'https://upload.wikimedia.org/wikipedia/commons/f/f2/Mono_Battery.jpg', 'D cell'),
    ('battery', '9V', 'https://upload.wikimedia.org/wikipedia/commons/8/8d/Duracell_9_Volt_0849.jpg', '9 V PP3 battery'),
    ('battery', 'CR2032', 'https://upload.wikimedia.org/wikipedia/commons/9/92/Toshiba_CR2032-92326.jpg', 'CR2032 coin cell'),
    ('battery', 'CR2025', 'https://upload.wikimedia.org/wikipedia/commons/c/c7/Coin-cells.jpg', 'Lithium coin cells'),
    ('battery', 'CR2016', 'https://upload.wikimedia.org/wikipedia/commons/c/c7/Coin-cells.jpg', 'Lithium coin cells'),
    ('battery', 'CR1220', 'https://upload.wikimedia.org/wikipedia/commons/c/c7/Coin-cells.jpg', 'Lithium coin cells'),
    ('battery', 'CR1225', 'https://upload.wikimedia.org/wikipedia/commons/c/c7/Coin-cells.jpg', 'Lithium coin cells'),
    ('battery', 'CR1616', 'https://upload.wikimedia.org/wikipedia/commons/c/c7/Coin-cells.jpg', 'Lithium coin cells'),
    ('battery', 'CR1620', 'https://upload.wikimedia.org/wikipedia/commons/c/c7/Coin-cells.jpg', 'Lithium coin cells'),
    ('battery', 'CR1632', 'https://upload.wikimedia.org/wikipedia/commons/c/c7/Coin-cells.jpg', 'Lithium coin cells'),
    ('battery', 'CR2430', 'https://upload.wikimedia.org/wikipedia/commons/c/c7/Coin-cells.jpg', 'Lithium coin cells'),
    ('battery', 'CR2450', 'https://upload.wikimedia.org/wikipedia/commons/c/c7/Coin-cells.jpg', 'Lithium coin cells'),
    ('battery', 'CR2477', 'https://upload.wikimedia.org/wikipedia/commons/c/c7/Coin-cells.jpg', 'Lithium coin cells'),
    ('battery', 'LR44', 'https://upload.wikimedia.org/wikipedia/commons/c/c7/Coin-cells.jpg', 'Button and coin cells')
) AS image(kind, name, url, caption)
  ON image.kind = profile.kind AND image.name = profile.name
WHERE NOT EXISTS (
  SELECT 1 FROM package_images AS existing WHERE existing.package_profile_id = profile.id AND existing.url = image.url
);
