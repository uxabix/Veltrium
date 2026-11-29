-- Migration 0002: Full component category and attribute library
-- Adds 30 component categories with comprehensive, type-specific attribute definitions.
-- General (cross-category) attributes are created with category_id = NULL.
-- Category-specific attributes are linked to their category.
--
-- Strategy: use INSERT ... ON CONFLICT DO NOTHING so the migration is idempotent
-- if a partial run already created some rows.

-- ============================================================
-- HELPER: temporary function so we can reference categories by
-- name when inserting attribute_definitions.
-- ============================================================

-- ============================================================
-- 1. CATEGORIES
-- ============================================================

INSERT INTO component_categories (name, description) VALUES
  ('Resistors',                    'Fixed resistors: through-hole and SMD.')                            ON CONFLICT (name) DO NOTHING;
INSERT INTO component_categories (name, description) VALUES
  ('Ceramic capacitors (MLCC)',    'Multilayer ceramic capacitors.')                                    ON CONFLICT (name) DO NOTHING;
INSERT INTO component_categories (name, description) VALUES
  ('Electrolytic capacitors',      'Aluminium electrolytic capacitors.')                                ON CONFLICT (name) DO NOTHING;
INSERT INTO component_categories (name, description) VALUES
  ('Tantalum capacitors',          'Tantalum and polymer tantalum capacitors.')                         ON CONFLICT (name) DO NOTHING;
INSERT INTO component_categories (name, description) VALUES
  ('Inductors',                    'Fixed inductors, chokes and power inductors.')                       ON CONFLICT (name) DO NOTHING;
INSERT INTO component_categories (name, description) VALUES
  ('Ferrite beads',                'Ferrite beads for EMI suppression.')                                ON CONFLICT (name) DO NOTHING;
INSERT INTO component_categories (name, description) VALUES
  ('MOSFETs (N-channel)',          'N-channel enhancement-mode MOSFETs.')                               ON CONFLICT (name) DO NOTHING;
INSERT INTO component_categories (name, description) VALUES
  ('MOSFETs (P-channel)',          'P-channel enhancement-mode MOSFETs.')                               ON CONFLICT (name) DO NOTHING;
INSERT INTO component_categories (name, description) VALUES
  ('BJTs (NPN)',                   'NPN bipolar junction transistors.')                                  ON CONFLICT (name) DO NOTHING;
INSERT INTO component_categories (name, description) VALUES
  ('BJTs (PNP)',                   'PNP bipolar junction transistors.')                                  ON CONFLICT (name) DO NOTHING;
INSERT INTO component_categories (name, description) VALUES
  ('Rectifier diodes',             'Standard and fast-recovery rectifier diodes.')                      ON CONFLICT (name) DO NOTHING;
INSERT INTO component_categories (name, description) VALUES
  ('Schottky diodes',              'Schottky barrier diodes.')                                          ON CONFLICT (name) DO NOTHING;
INSERT INTO component_categories (name, description) VALUES
  ('Zener diodes',                 'Voltage-reference and zener diodes.')                               ON CONFLICT (name) DO NOTHING;
INSERT INTO component_categories (name, description) VALUES
  ('TVS / ESD protection',         'Transient-voltage suppressors and ESD protection diodes.')          ON CONFLICT (name) DO NOTHING;
INSERT INTO component_categories (name, description) VALUES
  ('Optocouplers',                 'Optocouplers and photo-relays.')                                    ON CONFLICT (name) DO NOTHING;
INSERT INTO component_categories (name, description) VALUES
  ('LEDs',                         'Single LEDs: indicator and power.')                                 ON CONFLICT (name) DO NOTHING;
INSERT INTO component_categories (name, description) VALUES
  ('Voltage regulators (linear)',  'LDOs and linear voltage regulators.')                               ON CONFLICT (name) DO NOTHING;
INSERT INTO component_categories (name, description) VALUES
  ('Voltage regulators (switching)','Buck, boost and buck-boost switching regulators (ICs).')           ON CONFLICT (name) DO NOTHING;
INSERT INTO component_categories (name, description) VALUES
  ('Gate drivers',                 'MOSFET / IGBT gate driver ICs.')                                   ON CONFLICT (name) DO NOTHING;
INSERT INTO component_categories (name, description) VALUES
  ('Op-amps',                      'Operational amplifier ICs.')                                        ON CONFLICT (name) DO NOTHING;
INSERT INTO component_categories (name, description) VALUES
  ('Comparators',                  'Voltage comparator ICs.')                                           ON CONFLICT (name) DO NOTHING;
INSERT INTO component_categories (name, description) VALUES
  ('Logic ICs',                    'Digital logic gates, buffers, level shifters, latches and flip-flops.') ON CONFLICT (name) DO NOTHING;
INSERT INTO component_categories (name, description) VALUES
  ('Microcontrollers',             'Microcontroller units (MCUs).')                                     ON CONFLICT (name) DO NOTHING;
INSERT INTO component_categories (name, description) VALUES
  ('FPGAs / CPLDs',               'Field-programmable gate arrays and CPLDs.')                         ON CONFLICT (name) DO NOTHING;
INSERT INTO component_categories (name, description) VALUES
  ('Memory',                       'Flash, EEPROM, SRAM, SDRAM and other memory ICs.')                 ON CONFLICT (name) DO NOTHING;
INSERT INTO component_categories (name, description) VALUES
  ('Crystals / Oscillators',       'Quartz crystals, TCXO and MEMS oscillators.')                      ON CONFLICT (name) DO NOTHING;
INSERT INTO component_categories (name, description) VALUES
  ('Interface ICs',                'UART, RS-485, CAN, USB, SPI, I²C bridge and level-shifter ICs.')   ON CONFLICT (name) DO NOTHING;
INSERT INTO component_categories (name, description) VALUES
  ('Power modules / DC-DC',        'Integrated DC-DC converter modules.')                               ON CONFLICT (name) DO NOTHING;
INSERT INTO component_categories (name, description) VALUES
  ('Transformers',                 'Signal and power transformers.')                                    ON CONFLICT (name) DO NOTHING;
INSERT INTO component_categories (name, description) VALUES
  ('Connectors',                   'PCB connectors, headers, terminals and sockets.')                   ON CONFLICT (name) DO NOTHING;
INSERT INTO component_categories (name, description) VALUES
  ('Switches / Buttons',           'Tactile, toggle and slide switches.')                               ON CONFLICT (name) DO NOTHING;
INSERT INTO component_categories (name, description) VALUES
  ('Fuses / Protection',           'Fuses, PTC resettable fuses and circuit breakers.')                 ON CONFLICT (name) DO NOTHING;
INSERT INTO component_categories (name, description) VALUES
  ('Sensors',                      'Temperature, pressure, current, light and other sensors.')          ON CONFLICT (name) DO NOTHING;
INSERT INTO component_categories (name, description) VALUES
  ('RF / Wireless modules',        'Bluetooth, Wi-Fi, LoRa, Zigbee and other RF modules.')              ON CONFLICT (name) DO NOTHING;
INSERT INTO component_categories (name, description) VALUES
  ('Displays',                     'LCD, OLED, e-Paper and LED matrix displays.')                       ON CONFLICT (name) DO NOTHING;
INSERT INTO component_categories (name, description) VALUES
  ('Mechanical / Hardware',        'Screws, standoffs, heatsinks, thermal pads and other hardware.')    ON CONFLICT (name) DO NOTHING;
INSERT INTO component_categories (name, description) VALUES
  ('Miscellaneous ICs',            'ICs that do not fit other categories.')                             ON CONFLICT (name) DO NOTHING;


-- ============================================================
-- 2. GLOBAL / CROSS-CATEGORY ATTRIBUTE DEFINITIONS
--    (category_id = NULL — available to every category)
-- ============================================================

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
VALUES ('package',           'Package / Footprint',         'text',    NULL, NULL, 'component') ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
VALUES ('temp_min',          'Min. operating temp.',        'number',  '°C', NULL, 'component') ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
VALUES ('temp_max',          'Max. operating temp.',        'number',  '°C', NULL, 'component') ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
VALUES ('authenticity',      'Authenticity',                'enum',    NULL, NULL, 'component') ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_enum_options (attribute_definition_id, value, sort_order)
SELECT id, 'Original',          0 FROM attribute_definitions WHERE code = 'authenticity' ON CONFLICT DO NOTHING;
INSERT INTO attribute_enum_options (attribute_definition_id, value, sort_order)
SELECT id, 'Suspect / unknown', 1 FROM attribute_definitions WHERE code = 'authenticity' ON CONFLICT DO NOTHING;
INSERT INTO attribute_enum_options (attribute_definition_id, value, sort_order)
SELECT id, 'Confirmed fake',    2 FROM attribute_definitions WHERE code = 'authenticity' ON CONFLICT DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
VALUES ('source',            'Source / Supplier',           'text',    NULL, NULL, 'component') ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
VALUES ('rohs',              'RoHS compliant',              'boolean', NULL, NULL, 'component') ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
VALUES ('qty_in_use',        'Quantity in use',             'number',  'pcs',NULL, 'component') ON CONFLICT (code) DO NOTHING;


-- ============================================================
-- 3. RESISTORS
-- ============================================================

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'resistance', 'Resistance', 'number', 'Ω', id, 'component'
FROM component_categories WHERE name = 'Resistors' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'res_power', 'Rated power', 'number', 'W', id, 'component'
FROM component_categories WHERE name = 'Resistors' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'res_tolerance', 'Tolerance', 'number', '%', id, 'component'
FROM component_categories WHERE name = 'Resistors' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'res_tcr', 'Temp. coeff. of resistance (TCR)', 'number', 'ppm/°C', id, 'component'
FROM component_categories WHERE name = 'Resistors' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'res_vmax', 'Max. working voltage', 'number', 'V', id, 'component'
FROM component_categories WHERE name = 'Resistors' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'res_type', 'Resistor type', 'enum', NULL, id, 'component'
FROM component_categories WHERE name = 'Resistors' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_enum_options (attribute_definition_id, value, sort_order)
SELECT id, 'Thick film',  0 FROM attribute_definitions WHERE code = 'res_type' ON CONFLICT DO NOTHING;
INSERT INTO attribute_enum_options (attribute_definition_id, value, sort_order)
SELECT id, 'Thin film',   1 FROM attribute_definitions WHERE code = 'res_type' ON CONFLICT DO NOTHING;
INSERT INTO attribute_enum_options (attribute_definition_id, value, sort_order)
SELECT id, 'Wirewound',   2 FROM attribute_definitions WHERE code = 'res_type' ON CONFLICT DO NOTHING;
INSERT INTO attribute_enum_options (attribute_definition_id, value, sort_order)
SELECT id, 'Carbon film', 3 FROM attribute_definitions WHERE code = 'res_type' ON CONFLICT DO NOTHING;
INSERT INTO attribute_enum_options (attribute_definition_id, value, sort_order)
SELECT id, 'Metal oxide', 4 FROM attribute_definitions WHERE code = 'res_type' ON CONFLICT DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'res_noise', 'Noise index', 'number', 'dB', id, 'component'
FROM component_categories WHERE name = 'Resistors' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'res_pulsepow', 'Peak pulse power', 'number', 'W', id, 'component'
FROM component_categories WHERE name = 'Resistors' ON CONFLICT (code) DO NOTHING;


-- ============================================================
-- 4. CERAMIC CAPACITORS (MLCC)
-- ============================================================

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'cap_capacitance', 'Capacitance', 'number', 'µF', id, 'component'
FROM component_categories WHERE name = 'Ceramic capacitors (MLCC)' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'cap_voltage', 'Rated voltage', 'number', 'V', id, 'component'
FROM component_categories WHERE name = 'Ceramic capacitors (MLCC)' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'cap_tolerance', 'Capacitance tolerance', 'number', '%', id, 'component'
FROM component_categories WHERE name = 'Ceramic capacitors (MLCC)' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'cap_dielectric', 'Dielectric class', 'enum', NULL, id, 'component'
FROM component_categories WHERE name = 'Ceramic capacitors (MLCC)' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_enum_options (attribute_definition_id, value, sort_order)
SELECT id, 'C0G / NP0', 0 FROM attribute_definitions WHERE code = 'cap_dielectric' ON CONFLICT DO NOTHING;
INSERT INTO attribute_enum_options (attribute_definition_id, value, sort_order)
SELECT id, 'X5R',       1 FROM attribute_definitions WHERE code = 'cap_dielectric' ON CONFLICT DO NOTHING;
INSERT INTO attribute_enum_options (attribute_definition_id, value, sort_order)
SELECT id, 'X7R',       2 FROM attribute_definitions WHERE code = 'cap_dielectric' ON CONFLICT DO NOTHING;
INSERT INTO attribute_enum_options (attribute_definition_id, value, sort_order)
SELECT id, 'Y5V',       3 FROM attribute_definitions WHERE code = 'cap_dielectric' ON CONFLICT DO NOTHING;
INSERT INTO attribute_enum_options (attribute_definition_id, value, sort_order)
SELECT id, 'Z5U',       4 FROM attribute_definitions WHERE code = 'cap_dielectric' ON CONFLICT DO NOTHING;
INSERT INTO attribute_enum_options (attribute_definition_id, value, sort_order)
SELECT id, 'X8R',       5 FROM attribute_definitions WHERE code = 'cap_dielectric' ON CONFLICT DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'cap_esr', 'ESR @ 1 MHz', 'number', 'mΩ', id, 'component'
FROM component_categories WHERE name = 'Ceramic capacitors (MLCC)' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'cap_srf', 'Self-resonant frequency', 'number', 'MHz', id, 'component'
FROM component_categories WHERE name = 'Ceramic capacitors (MLCC)' ON CONFLICT (code) DO NOTHING;


-- ============================================================
-- 5. ELECTROLYTIC CAPACITORS
-- ============================================================

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'elcap_capacitance', 'Capacitance', 'number', 'µF', id, 'component'
FROM component_categories WHERE name = 'Electrolytic capacitors' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'elcap_voltage', 'Rated voltage', 'number', 'V', id, 'component'
FROM component_categories WHERE name = 'Electrolytic capacitors' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'elcap_tolerance', 'Capacitance tolerance', 'number', '%', id, 'component'
FROM component_categories WHERE name = 'Electrolytic capacitors' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'elcap_esr', 'ESR @ 100 kHz', 'number', 'mΩ', id, 'component'
FROM component_categories WHERE name = 'Electrolytic capacitors' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'elcap_ripple', 'Max. ripple current', 'number', 'mA', id, 'component'
FROM component_categories WHERE name = 'Electrolytic capacitors' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'elcap_lifetime', 'Lifetime @ max. temp', 'number', 'h', id, 'component'
FROM component_categories WHERE name = 'Electrolytic capacitors' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'elcap_leakage', 'Leakage current', 'number', 'µA', id, 'component'
FROM component_categories WHERE name = 'Electrolytic capacitors' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'elcap_series', 'Series (Low-ESR / standard)', 'enum', NULL, id, 'component'
FROM component_categories WHERE name = 'Electrolytic capacitors' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_enum_options (attribute_definition_id, value, sort_order)
SELECT id, 'Standard',          0 FROM attribute_definitions WHERE code = 'elcap_series' ON CONFLICT DO NOTHING;
INSERT INTO attribute_enum_options (attribute_definition_id, value, sort_order)
SELECT id, 'Low ESR',           1 FROM attribute_definitions WHERE code = 'elcap_series' ON CONFLICT DO NOTHING;
INSERT INTO attribute_enum_options (attribute_definition_id, value, sort_order)
SELECT id, 'Ultra-low ESR',     2 FROM attribute_definitions WHERE code = 'elcap_series' ON CONFLICT DO NOTHING;
INSERT INTO attribute_enum_options (attribute_definition_id, value, sort_order)
SELECT id, 'Polymer',           3 FROM attribute_definitions WHERE code = 'elcap_series' ON CONFLICT DO NOTHING;
INSERT INTO attribute_enum_options (attribute_definition_id, value, sort_order)
SELECT id, 'Bi-polar',          4 FROM attribute_definitions WHERE code = 'elcap_series' ON CONFLICT DO NOTHING;


-- ============================================================
-- 6. TANTALUM CAPACITORS
-- ============================================================

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'tancap_capacitance', 'Capacitance', 'number', 'µF', id, 'component'
FROM component_categories WHERE name = 'Tantalum capacitors' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'tancap_voltage', 'Rated voltage', 'number', 'V', id, 'component'
FROM component_categories WHERE name = 'Tantalum capacitors' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'tancap_esr', 'ESR @ 100 kHz', 'number', 'mΩ', id, 'component'
FROM component_categories WHERE name = 'Tantalum capacitors' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'tancap_tolerance', 'Capacitance tolerance', 'number', '%', id, 'component'
FROM component_categories WHERE name = 'Tantalum capacitors' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'tancap_dcl', 'DC leakage current', 'number', 'µA', id, 'component'
FROM component_categories WHERE name = 'Tantalum capacitors' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'tancap_type', 'Type', 'enum', NULL, id, 'component'
FROM component_categories WHERE name = 'Tantalum capacitors' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_enum_options (attribute_definition_id, value, sort_order)
SELECT id, 'MnO₂ (standard)', 0 FROM attribute_definitions WHERE code = 'tancap_type' ON CONFLICT DO NOTHING;
INSERT INTO attribute_enum_options (attribute_definition_id, value, sort_order)
SELECT id, 'Polymer',          1 FROM attribute_definitions WHERE code = 'tancap_type' ON CONFLICT DO NOTHING;


-- ============================================================
-- 7. INDUCTORS
-- ============================================================

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'ind_inductance', 'Inductance', 'number', 'µH', id, 'component'
FROM component_categories WHERE name = 'Inductors' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'ind_tolerance', 'Inductance tolerance', 'number', '%', id, 'component'
FROM component_categories WHERE name = 'Inductors' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'ind_isat', 'Saturation current (Isat)', 'number', 'A', id, 'component'
FROM component_categories WHERE name = 'Inductors' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'ind_irms', 'RMS rated current (Irms)', 'number', 'A', id, 'component'
FROM component_categories WHERE name = 'Inductors' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'ind_dcr', 'DC resistance (DCR)', 'number', 'mΩ', id, 'component'
FROM component_categories WHERE name = 'Inductors' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'ind_srf', 'Self-resonant frequency', 'number', 'MHz', id, 'component'
FROM component_categories WHERE name = 'Inductors' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'ind_q', 'Q factor @ test freq.', 'number', '', id, 'component'
FROM component_categories WHERE name = 'Inductors' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'ind_type', 'Core type', 'enum', NULL, id, 'component'
FROM component_categories WHERE name = 'Inductors' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_enum_options (attribute_definition_id, value, sort_order)
SELECT id, 'Ferrite',       0 FROM attribute_definitions WHERE code = 'ind_type' ON CONFLICT DO NOTHING;
INSERT INTO attribute_enum_options (attribute_definition_id, value, sort_order)
SELECT id, 'Iron powder',   1 FROM attribute_definitions WHERE code = 'ind_type' ON CONFLICT DO NOTHING;
INSERT INTO attribute_enum_options (attribute_definition_id, value, sort_order)
SELECT id, 'Molypermalloy', 2 FROM attribute_definitions WHERE code = 'ind_type' ON CONFLICT DO NOTHING;
INSERT INTO attribute_enum_options (attribute_definition_id, value, sort_order)
SELECT id, 'Air core',      3 FROM attribute_definitions WHERE code = 'ind_type' ON CONFLICT DO NOTHING;
INSERT INTO attribute_enum_options (attribute_definition_id, value, sort_order)
SELECT id, 'Shielded',      4 FROM attribute_definitions WHERE code = 'ind_type' ON CONFLICT DO NOTHING;


-- ============================================================
-- 8. FERRITE BEADS
-- ============================================================

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'fb_impedance', 'Impedance @ 100 MHz', 'number', 'Ω', id, 'component'
FROM component_categories WHERE name = 'Ferrite beads' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'fb_dcr', 'DC resistance (DCR)', 'number', 'mΩ', id, 'component'
FROM component_categories WHERE name = 'Ferrite beads' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'fb_current', 'Rated current', 'number', 'A', id, 'component'
FROM component_categories WHERE name = 'Ferrite beads' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'fb_impedance_1g', 'Impedance @ 1 GHz', 'number', 'Ω', id, 'component'
FROM component_categories WHERE name = 'Ferrite beads' ON CONFLICT (code) DO NOTHING;


-- ============================================================
-- 9. MOSFETs (shared helper — N and P share same param codes)
-- ============================================================

-- N-channel MOSFETs
INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'nmos_vds', 'V_DS (max)', 'number', 'V', id, 'component'
FROM component_categories WHERE name = 'MOSFETs (N-channel)' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'nmos_vgs', 'V_GS (max)', 'number', 'V', id, 'component'
FROM component_categories WHERE name = 'MOSFETs (N-channel)' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'nmos_vgsth', 'V_GS(th) gate threshold', 'number', 'V', id, 'component'
FROM component_categories WHERE name = 'MOSFETs (N-channel)' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'nmos_rdson', 'R_DS(on) @ given V_GS', 'number', 'mΩ', id, 'component'
FROM component_categories WHERE name = 'MOSFETs (N-channel)' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'nmos_rdson_vgs', 'V_GS for R_DS(on) spec', 'number', 'V', id, 'component'
FROM component_categories WHERE name = 'MOSFETs (N-channel)' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'nmos_id', 'Continuous drain current (I_D)', 'number', 'A', id, 'component'
FROM component_categories WHERE name = 'MOSFETs (N-channel)' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'nmos_idpeak', 'Peak pulsed drain current (I_DM)', 'number', 'A', id, 'component'
FROM component_categories WHERE name = 'MOSFETs (N-channel)' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'nmos_pd', 'Power dissipation (P_D)', 'number', 'W', id, 'component'
FROM component_categories WHERE name = 'MOSFETs (N-channel)' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'nmos_qg', 'Total gate charge (Q_g)', 'number', 'nC', id, 'component'
FROM component_categories WHERE name = 'MOSFETs (N-channel)' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'nmos_qgs', 'Gate-source charge (Q_gs)', 'number', 'nC', id, 'component'
FROM component_categories WHERE name = 'MOSFETs (N-channel)' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'nmos_qgd', 'Gate-drain charge (Q_gd) Miller', 'number', 'nC', id, 'component'
FROM component_categories WHERE name = 'MOSFETs (N-channel)' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'nmos_ciss', 'Input capacitance (C_iss)', 'number', 'pF', id, 'component'
FROM component_categories WHERE name = 'MOSFETs (N-channel)' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'nmos_coss', 'Output capacitance (C_oss)', 'number', 'pF', id, 'component'
FROM component_categories WHERE name = 'MOSFETs (N-channel)' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'nmos_crss', 'Reverse transfer capacitance (C_rss)', 'number', 'pF', id, 'component'
FROM component_categories WHERE name = 'MOSFETs (N-channel)' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'nmos_td_on', 'Turn-on delay time (t_d(on))', 'number', 'ns', id, 'component'
FROM component_categories WHERE name = 'MOSFETs (N-channel)' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'nmos_td_off', 'Turn-off delay time (t_d(off))', 'number', 'ns', id, 'component'
FROM component_categories WHERE name = 'MOSFETs (N-channel)' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'nmos_rthja', 'Thermal resistance junction-ambient (R_θJA)', 'number', '°C/W', id, 'component'
FROM component_categories WHERE name = 'MOSFETs (N-channel)' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'nmos_rthjc', 'Thermal resistance junction-case (R_θJC)', 'number', '°C/W', id, 'component'
FROM component_categories WHERE name = 'MOSFETs (N-channel)' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'nmos_eas', 'Single-pulse avalanche energy (E_AS)', 'number', 'mJ', id, 'component'
FROM component_categories WHERE name = 'MOSFETs (N-channel)' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'nmos_body_diode_vf', 'Body diode forward voltage (V_F)', 'number', 'V', id, 'component'
FROM component_categories WHERE name = 'MOSFETs (N-channel)' ON CONFLICT (code) DO NOTHING;

-- P-channel MOSFETs (identical param set, different codes to avoid conflict)
INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'pmos_vds', 'V_DS (max)', 'number', 'V', id, 'component'
FROM component_categories WHERE name = 'MOSFETs (P-channel)' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'pmos_vgs', 'V_GS (max)', 'number', 'V', id, 'component'
FROM component_categories WHERE name = 'MOSFETs (P-channel)' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'pmos_vgsth', 'V_GS(th) gate threshold', 'number', 'V', id, 'component'
FROM component_categories WHERE name = 'MOSFETs (P-channel)' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'pmos_rdson', 'R_DS(on) @ given V_GS', 'number', 'mΩ', id, 'component'
FROM component_categories WHERE name = 'MOSFETs (P-channel)' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'pmos_rdson_vgs', 'V_GS for R_DS(on) spec', 'number', 'V', id, 'component'
FROM component_categories WHERE name = 'MOSFETs (P-channel)' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'pmos_id', 'Continuous drain current (I_D)', 'number', 'A', id, 'component'
FROM component_categories WHERE name = 'MOSFETs (P-channel)' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'pmos_idpeak', 'Peak pulsed drain current (I_DM)', 'number', 'A', id, 'component'
FROM component_categories WHERE name = 'MOSFETs (P-channel)' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'pmos_pd', 'Power dissipation (P_D)', 'number', 'W', id, 'component'
FROM component_categories WHERE name = 'MOSFETs (P-channel)' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'pmos_qg', 'Total gate charge (Q_g)', 'number', 'nC', id, 'component'
FROM component_categories WHERE name = 'MOSFETs (P-channel)' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'pmos_qgs', 'Gate-source charge (Q_gs)', 'number', 'nC', id, 'component'
FROM component_categories WHERE name = 'MOSFETs (P-channel)' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'pmos_qgd', 'Gate-drain charge (Q_gd) Miller', 'number', 'nC', id, 'component'
FROM component_categories WHERE name = 'MOSFETs (P-channel)' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'pmos_ciss', 'Input capacitance (C_iss)', 'number', 'pF', id, 'component'
FROM component_categories WHERE name = 'MOSFETs (P-channel)' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'pmos_coss', 'Output capacitance (C_oss)', 'number', 'pF', id, 'component'
FROM component_categories WHERE name = 'MOSFETs (P-channel)' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'pmos_crss', 'Reverse transfer capacitance (C_rss)', 'number', 'pF', id, 'component'
FROM component_categories WHERE name = 'MOSFETs (P-channel)' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'pmos_pd_pk', 'Power dissipation (P_D)', 'number', 'W', id, 'component'
FROM component_categories WHERE name = 'MOSFETs (P-channel)' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'pmos_rthja', 'Thermal resistance junction-ambient (R_θJA)', 'number', '°C/W', id, 'component'
FROM component_categories WHERE name = 'MOSFETs (P-channel)' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'pmos_rthjc', 'Thermal resistance junction-case (R_θJC)', 'number', '°C/W', id, 'component'
FROM component_categories WHERE name = 'MOSFETs (P-channel)' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'pmos_body_diode_vf', 'Body diode forward voltage (V_F)', 'number', 'V', id, 'component'
FROM component_categories WHERE name = 'MOSFETs (P-channel)' ON CONFLICT (code) DO NOTHING;


-- ============================================================
-- 10. BJTs (NPN + PNP — separate code namespaces)
-- ============================================================

-- NPN
INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'npn_vceo', 'V_CEO (C-E breakdown)', 'number', 'V', id, 'component'
FROM component_categories WHERE name = 'BJTs (NPN)' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'npn_vcbo', 'V_CBO (C-B breakdown)', 'number', 'V', id, 'component'
FROM component_categories WHERE name = 'BJTs (NPN)' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'npn_vebo', 'V_EBO (E-B breakdown)', 'number', 'V', id, 'component'
FROM component_categories WHERE name = 'BJTs (NPN)' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'npn_ic', 'Collector current (I_C cont.)', 'number', 'A', id, 'component'
FROM component_categories WHERE name = 'BJTs (NPN)' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'npn_icpeak', 'Peak collector current (I_CM)', 'number', 'A', id, 'component'
FROM component_categories WHERE name = 'BJTs (NPN)' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'npn_pd', 'Power dissipation (P_D)', 'number', 'W', id, 'component'
FROM component_categories WHERE name = 'BJTs (NPN)' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'npn_hfe_min', 'DC current gain h_FE (min)', 'number', '', id, 'component'
FROM component_categories WHERE name = 'BJTs (NPN)' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'npn_hfe_max', 'DC current gain h_FE (max)', 'number', '', id, 'component'
FROM component_categories WHERE name = 'BJTs (NPN)' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'npn_ft', 'Transition frequency (f_T)', 'number', 'MHz', id, 'component'
FROM component_categories WHERE name = 'BJTs (NPN)' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'npn_vcesat', 'V_CE(sat) @ given I_C/I_B', 'number', 'V', id, 'component'
FROM component_categories WHERE name = 'BJTs (NPN)' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'npn_cob', 'C_ob output capacitance', 'number', 'pF', id, 'component'
FROM component_categories WHERE name = 'BJTs (NPN)' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'npn_rthja', 'Thermal resistance junction-ambient', 'number', '°C/W', id, 'component'
FROM component_categories WHERE name = 'BJTs (NPN)' ON CONFLICT (code) DO NOTHING;

-- PNP
INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'pnp_vceo', 'V_CEO (C-E breakdown)', 'number', 'V', id, 'component'
FROM component_categories WHERE name = 'BJTs (PNP)' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'pnp_vcbo', 'V_CBO (C-B breakdown)', 'number', 'V', id, 'component'
FROM component_categories WHERE name = 'BJTs (PNP)' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'pnp_vebo', 'V_EBO (E-B breakdown)', 'number', 'V', id, 'component'
FROM component_categories WHERE name = 'BJTs (PNP)' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'pnp_ic', 'Collector current (I_C cont.)', 'number', 'A', id, 'component'
FROM component_categories WHERE name = 'BJTs (PNP)' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'pnp_icpeak', 'Peak collector current (I_CM)', 'number', 'A', id, 'component'
FROM component_categories WHERE name = 'BJTs (PNP)' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'pnp_pd', 'Power dissipation (P_D)', 'number', 'W', id, 'component'
FROM component_categories WHERE name = 'BJTs (PNP)' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'pnp_hfe_min', 'DC current gain h_FE (min)', 'number', '', id, 'component'
FROM component_categories WHERE name = 'BJTs (PNP)' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'pnp_hfe_max', 'DC current gain h_FE (max)', 'number', '', id, 'component'
FROM component_categories WHERE name = 'BJTs (PNP)' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'pnp_ft', 'Transition frequency (f_T)', 'number', 'MHz', id, 'component'
FROM component_categories WHERE name = 'BJTs (PNP)' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'pnp_vcesat', 'V_CE(sat) @ given I_C/I_B', 'number', 'V', id, 'component'
FROM component_categories WHERE name = 'BJTs (PNP)' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'pnp_rthja', 'Thermal resistance junction-ambient', 'number', '°C/W', id, 'component'
FROM component_categories WHERE name = 'BJTs (PNP)' ON CONFLICT (code) DO NOTHING;


-- ============================================================
-- 11. RECTIFIER DIODES
-- ============================================================

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'diode_vf', 'Forward voltage (V_F) @ If', 'number', 'V', id, 'component'
FROM component_categories WHERE name = 'Rectifier diodes' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'diode_vr', 'Reverse voltage (V_R max)', 'number', 'V', id, 'component'
FROM component_categories WHERE name = 'Rectifier diodes' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'diode_if', 'Average forward current (I_F)', 'number', 'A', id, 'component'
FROM component_categories WHERE name = 'Rectifier diodes' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'diode_ifsm', 'Non-repetitive surge current (I_FSM)', 'number', 'A', id, 'component'
FROM component_categories WHERE name = 'Rectifier diodes' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'diode_ir', 'Reverse leakage current (I_R)', 'number', 'µA', id, 'component'
FROM component_categories WHERE name = 'Rectifier diodes' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'diode_cd', 'Junction capacitance (C_d)', 'number', 'pF', id, 'component'
FROM component_categories WHERE name = 'Rectifier diodes' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'diode_trr', 'Reverse recovery time (t_rr)', 'number', 'ns', id, 'component'
FROM component_categories WHERE name = 'Rectifier diodes' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'diode_pd', 'Power dissipation', 'number', 'W', id, 'component'
FROM component_categories WHERE name = 'Rectifier diodes' ON CONFLICT (code) DO NOTHING;


-- ============================================================
-- 12. SCHOTTKY DIODES
-- ============================================================

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'schottky_vf', 'Forward voltage (V_F) @ If', 'number', 'V', id, 'component'
FROM component_categories WHERE name = 'Schottky diodes' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'schottky_vr', 'Reverse voltage (V_R max)', 'number', 'V', id, 'component'
FROM component_categories WHERE name = 'Schottky diodes' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'schottky_if', 'Average forward current (I_F)', 'number', 'A', id, 'component'
FROM component_categories WHERE name = 'Schottky diodes' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'schottky_ifsm', 'Surge current (I_FSM)', 'number', 'A', id, 'component'
FROM component_categories WHERE name = 'Schottky diodes' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'schottky_ir', 'Reverse leakage current (I_R)', 'number', 'µA', id, 'component'
FROM component_categories WHERE name = 'Schottky diodes' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'schottky_cd', 'Junction capacitance (C_d)', 'number', 'pF', id, 'component'
FROM component_categories WHERE name = 'Schottky diodes' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'schottky_pd', 'Power dissipation', 'number', 'W', id, 'component'
FROM component_categories WHERE name = 'Schottky diodes' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'schottky_config', 'Configuration', 'enum', NULL, id, 'component'
FROM component_categories WHERE name = 'Schottky diodes' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_enum_options (attribute_definition_id, value, sort_order)
SELECT id, 'Single',          0 FROM attribute_definitions WHERE code = 'schottky_config' ON CONFLICT DO NOTHING;
INSERT INTO attribute_enum_options (attribute_definition_id, value, sort_order)
SELECT id, 'Dual common cathode', 1 FROM attribute_definitions WHERE code = 'schottky_config' ON CONFLICT DO NOTHING;
INSERT INTO attribute_enum_options (attribute_definition_id, value, sort_order)
SELECT id, 'Dual common anode',   2 FROM attribute_definitions WHERE code = 'schottky_config' ON CONFLICT DO NOTHING;
INSERT INTO attribute_enum_options (attribute_definition_id, value, sort_order)
SELECT id, 'Bridge',              3 FROM attribute_definitions WHERE code = 'schottky_config' ON CONFLICT DO NOTHING;


-- ============================================================
-- 13. ZENER DIODES
-- ============================================================

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'zener_vz', 'Zener voltage (V_Z)', 'number', 'V', id, 'component'
FROM component_categories WHERE name = 'Zener diodes' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'zener_vz_tol', 'Zener voltage tolerance', 'number', '%', id, 'component'
FROM component_categories WHERE name = 'Zener diodes' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'zener_pz', 'Power dissipation (P_Z)', 'number', 'mW', id, 'component'
FROM component_categories WHERE name = 'Zener diodes' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'zener_izt', 'Test current (I_ZT)', 'number', 'mA', id, 'component'
FROM component_categories WHERE name = 'Zener diodes' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'zener_zzt', 'Dynamic impedance (Z_ZT) @ I_ZT', 'number', 'Ω', id, 'component'
FROM component_categories WHERE name = 'Zener diodes' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'zener_ir', 'Reverse leakage current (I_R)', 'number', 'µA', id, 'component'
FROM component_categories WHERE name = 'Zener diodes' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'zener_tc', 'Temperature coefficient', 'number', 'mV/°C', id, 'component'
FROM component_categories WHERE name = 'Zener diodes' ON CONFLICT (code) DO NOTHING;


-- ============================================================
-- 14. TVS / ESD PROTECTION
-- ============================================================

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'tvs_vbr', 'Breakdown voltage (V_BR)', 'number', 'V', id, 'component'
FROM component_categories WHERE name = 'TVS / ESD protection' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'tvs_vclamp', 'Clamping voltage (V_clamp) @ I_PP', 'number', 'V', id, 'component'
FROM component_categories WHERE name = 'TVS / ESD protection' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'tvs_ipp', 'Peak pulse current (I_PP)', 'number', 'A', id, 'component'
FROM component_categories WHERE name = 'TVS / ESD protection' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'tvs_pppm', 'Peak pulse power (P_PPM)', 'number', 'W', id, 'component'
FROM component_categories WHERE name = 'TVS / ESD protection' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'tvs_cio', 'I/O capacitance (C_IO)', 'number', 'pF', id, 'component'
FROM component_categories WHERE name = 'TVS / ESD protection' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'tvs_channels', 'Number of protection channels', 'number', '', id, 'component'
FROM component_categories WHERE name = 'TVS / ESD protection' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'tvs_polarity', 'Polarity', 'enum', NULL, id, 'component'
FROM component_categories WHERE name = 'TVS / ESD protection' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_enum_options (attribute_definition_id, value, sort_order)
SELECT id, 'Unidirectional', 0 FROM attribute_definitions WHERE code = 'tvs_polarity' ON CONFLICT DO NOTHING;
INSERT INTO attribute_enum_options (attribute_definition_id, value, sort_order)
SELECT id, 'Bidirectional',  1 FROM attribute_definitions WHERE code = 'tvs_polarity' ON CONFLICT DO NOTHING;


-- ============================================================
-- 15. OPTOCOUPLERS
-- ============================================================

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'opto_ctr_min', 'Current transfer ratio (CTR min)', 'number', '%', id, 'component'
FROM component_categories WHERE name = 'Optocouplers' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'opto_ctr_max', 'Current transfer ratio (CTR max)', 'number', '%', id, 'component'
FROM component_categories WHERE name = 'Optocouplers' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'opto_if', 'LED forward current (I_F max)', 'number', 'mA', id, 'component'
FROM component_categories WHERE name = 'Optocouplers' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'opto_vce_sat', 'Output V_CE(sat)', 'number', 'V', id, 'component'
FROM component_categories WHERE name = 'Optocouplers' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'opto_bvceo', 'Collector-emitter breakdown (BV_CEO)', 'number', 'V', id, 'component'
FROM component_categories WHERE name = 'Optocouplers' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'opto_bandwidth', 'Bandwidth / data rate', 'number', 'kbit/s', id, 'component'
FROM component_categories WHERE name = 'Optocouplers' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'opto_isolation', 'Isolation voltage (V_ISO)', 'number', 'V', id, 'component'
FROM component_categories WHERE name = 'Optocouplers' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'opto_channels', 'Number of channels', 'number', '', id, 'component'
FROM component_categories WHERE name = 'Optocouplers' ON CONFLICT (code) DO NOTHING;


-- ============================================================
-- 16. LEDs
-- ============================================================

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'led_color', 'Color / wavelength', 'text', NULL, id, 'component'
FROM component_categories WHERE name = 'LEDs' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'led_vf', 'Forward voltage (V_F)', 'number', 'V', id, 'component'
FROM component_categories WHERE name = 'LEDs' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'led_if', 'Forward current (I_F)', 'number', 'mA', id, 'component'
FROM component_categories WHERE name = 'LEDs' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'led_iv', 'Luminous intensity (I_V)', 'number', 'mcd', id, 'component'
FROM component_categories WHERE name = 'LEDs' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'led_angle', 'Viewing angle (2θ½)', 'number', '°', id, 'component'
FROM component_categories WHERE name = 'LEDs' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'led_wavelength', 'Dominant wavelength', 'number', 'nm', id, 'component'
FROM component_categories WHERE name = 'LEDs' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'led_vr', 'Reverse voltage (V_R max)', 'number', 'V', id, 'component'
FROM component_categories WHERE name = 'LEDs' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'led_power', 'Radiant power', 'number', 'mW', id, 'component'
FROM component_categories WHERE name = 'LEDs' ON CONFLICT (code) DO NOTHING;


-- ============================================================
-- 17. VOLTAGE REGULATORS (LINEAR / LDO)
-- ============================================================

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'ldo_vout', 'Output voltage (V_out)', 'number', 'V', id, 'component'
FROM component_categories WHERE name = 'Voltage regulators (linear)' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'ldo_vout_adj', 'Adjustable output', 'boolean', NULL, id, 'component'
FROM component_categories WHERE name = 'Voltage regulators (linear)' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'ldo_vin_max', 'Max. input voltage (V_in)', 'number', 'V', id, 'component'
FROM component_categories WHERE name = 'Voltage regulators (linear)' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'ldo_dropout', 'Dropout voltage', 'number', 'mV', id, 'component'
FROM component_categories WHERE name = 'Voltage regulators (linear)' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'ldo_iout', 'Output current (I_out max)', 'number', 'mA', id, 'component'
FROM component_categories WHERE name = 'Voltage regulators (linear)' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'ldo_iq', 'Quiescent current (I_Q)', 'number', 'µA', id, 'component'
FROM component_categories WHERE name = 'Voltage regulators (linear)' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'ldo_psrr', 'PSRR @ 100 Hz', 'number', 'dB', id, 'component'
FROM component_categories WHERE name = 'Voltage regulators (linear)' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'ldo_noise', 'Output noise voltage (RMS)', 'number', 'µV', id, 'component'
FROM component_categories WHERE name = 'Voltage regulators (linear)' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'ldo_rthja', 'Thermal resistance (R_θJA)', 'number', '°C/W', id, 'component'
FROM component_categories WHERE name = 'Voltage regulators (linear)' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'ldo_en_pin', 'Enable pin present', 'boolean', NULL, id, 'component'
FROM component_categories WHERE name = 'Voltage regulators (linear)' ON CONFLICT (code) DO NOTHING;


-- ============================================================
-- 18. VOLTAGE REGULATORS (SWITCHING)
-- ============================================================

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'sw_topology', 'Topology', 'enum', NULL, id, 'component'
FROM component_categories WHERE name = 'Voltage regulators (switching)' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_enum_options (attribute_definition_id, value, sort_order)
SELECT id, 'Buck',           0 FROM attribute_definitions WHERE code = 'sw_topology' ON CONFLICT DO NOTHING;
INSERT INTO attribute_enum_options (attribute_definition_id, value, sort_order)
SELECT id, 'Boost',          1 FROM attribute_definitions WHERE code = 'sw_topology' ON CONFLICT DO NOTHING;
INSERT INTO attribute_enum_options (attribute_definition_id, value, sort_order)
SELECT id, 'Buck-boost',     2 FROM attribute_definitions WHERE code = 'sw_topology' ON CONFLICT DO NOTHING;
INSERT INTO attribute_enum_options (attribute_definition_id, value, sort_order)
SELECT id, 'Flyback',        3 FROM attribute_definitions WHERE code = 'sw_topology' ON CONFLICT DO NOTHING;
INSERT INTO attribute_enum_options (attribute_definition_id, value, sort_order)
SELECT id, 'SEPIC',          4 FROM attribute_definitions WHERE code = 'sw_topology' ON CONFLICT DO NOTHING;
INSERT INTO attribute_enum_options (attribute_definition_id, value, sort_order)
SELECT id, 'Forward',        5 FROM attribute_definitions WHERE code = 'sw_topology' ON CONFLICT DO NOTHING;
INSERT INTO attribute_enum_options (attribute_definition_id, value, sort_order)
SELECT id, 'Inverting',      6 FROM attribute_definitions WHERE code = 'sw_topology' ON CONFLICT DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'sw_vin_min', 'Min. input voltage', 'number', 'V', id, 'component'
FROM component_categories WHERE name = 'Voltage regulators (switching)' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'sw_vin_max', 'Max. input voltage', 'number', 'V', id, 'component'
FROM component_categories WHERE name = 'Voltage regulators (switching)' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'sw_vout', 'Output voltage (fixed or range)', 'text', 'V', id, 'component'
FROM component_categories WHERE name = 'Voltage regulators (switching)' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'sw_iout', 'Max. output current', 'number', 'A', id, 'component'
FROM component_categories WHERE name = 'Voltage regulators (switching)' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'sw_fsw', 'Switching frequency', 'number', 'kHz', id, 'component'
FROM component_categories WHERE name = 'Voltage regulators (switching)' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'sw_efficiency', 'Peak efficiency', 'number', '%', id, 'component'
FROM component_categories WHERE name = 'Voltage regulators (switching)' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'sw_iq', 'Quiescent / no-load current', 'number', 'µA', id, 'component'
FROM component_categories WHERE name = 'Voltage regulators (switching)' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'sw_int_switch', 'Integrated power switch', 'boolean', NULL, id, 'component'
FROM component_categories WHERE name = 'Voltage regulators (switching)' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'sw_soft_start', 'Soft-start', 'boolean', NULL, id, 'component'
FROM component_categories WHERE name = 'Voltage regulators (switching)' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'sw_sync', 'Sync-able frequency', 'boolean', NULL, id, 'component'
FROM component_categories WHERE name = 'Voltage regulators (switching)' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'sw_ilim', 'Peak inductor / switch current limit', 'number', 'A', id, 'component'
FROM component_categories WHERE name = 'Voltage regulators (switching)' ON CONFLICT (code) DO NOTHING;


-- ============================================================
-- 19. GATE DRIVERS
-- ============================================================

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'gd_vcc', 'Supply voltage (V_CC)', 'number', 'V', id, 'component'
FROM component_categories WHERE name = 'Gate drivers' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'gd_isource', 'Peak source current', 'number', 'A', id, 'component'
FROM component_categories WHERE name = 'Gate drivers' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'gd_isink', 'Peak sink current', 'number', 'A', id, 'component'
FROM component_categories WHERE name = 'Gate drivers' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'gd_prop_delay', 'Propagation delay (t_pd)', 'number', 'ns', id, 'component'
FROM component_categories WHERE name = 'Gate drivers' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'gd_channels', 'Number of channels', 'number', '', id, 'component'
FROM component_categories WHERE name = 'Gate drivers' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'gd_topology', 'Driver topology', 'enum', NULL, id, 'component'
FROM component_categories WHERE name = 'Gate drivers' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_enum_options (attribute_definition_id, value, sort_order)
SELECT id, 'Non-inverting',    0 FROM attribute_definitions WHERE code = 'gd_topology' ON CONFLICT DO NOTHING;
INSERT INTO attribute_enum_options (attribute_definition_id, value, sort_order)
SELECT id, 'Inverting',        1 FROM attribute_definitions WHERE code = 'gd_topology' ON CONFLICT DO NOTHING;
INSERT INTO attribute_enum_options (attribute_definition_id, value, sort_order)
SELECT id, 'Half-bridge',      2 FROM attribute_definitions WHERE code = 'gd_topology' ON CONFLICT DO NOTHING;
INSERT INTO attribute_enum_options (attribute_definition_id, value, sort_order)
SELECT id, 'Bootstrap H-side', 3 FROM attribute_definitions WHERE code = 'gd_topology' ON CONFLICT DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'gd_uvlo', 'UVLO threshold', 'number', 'V', id, 'component'
FROM component_categories WHERE name = 'Gate drivers' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'gd_isolated', 'Galvanic isolation', 'boolean', NULL, id, 'component'
FROM component_categories WHERE name = 'Gate drivers' ON CONFLICT (code) DO NOTHING;


-- ============================================================
-- 20. OP-AMPS
-- ============================================================

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'opa_gbp', 'Gain-bandwidth product (GBP)', 'number', 'MHz', id, 'component'
FROM component_categories WHERE name = 'Op-amps' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'opa_vos', 'Input offset voltage (V_OS)', 'number', 'µV', id, 'component'
FROM component_categories WHERE name = 'Op-amps' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'opa_vos_drift', 'V_OS temperature drift', 'number', 'µV/°C', id, 'component'
FROM component_categories WHERE name = 'Op-amps' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'opa_ib', 'Input bias current (I_B)', 'number', 'pA', id, 'component'
FROM component_categories WHERE name = 'Op-amps' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'opa_sr', 'Slew rate (SR)', 'number', 'V/µs', id, 'component'
FROM component_categories WHERE name = 'Op-amps' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'opa_vcc_min', 'Min. supply voltage', 'number', 'V', id, 'component'
FROM component_categories WHERE name = 'Op-amps' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'opa_vcc_max', 'Max. supply voltage', 'number', 'V', id, 'component'
FROM component_categories WHERE name = 'Op-amps' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'opa_icc', 'Supply current per amplifier (I_CC)', 'number', 'µA', id, 'component'
FROM component_categories WHERE name = 'Op-amps' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'opa_vn', 'Voltage noise density (e_n)', 'number', 'nV/√Hz', id, 'component'
FROM component_categories WHERE name = 'Op-amps' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'opa_in', 'Current noise density (i_n)', 'number', 'fA/√Hz', id, 'component'
FROM component_categories WHERE name = 'Op-amps' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'opa_cmrr', 'Common-mode rejection ratio (CMRR)', 'number', 'dB', id, 'component'
FROM component_categories WHERE name = 'Op-amps' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'opa_rrin', 'Rail-to-rail input', 'boolean', NULL, id, 'component'
FROM component_categories WHERE name = 'Op-amps' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'opa_rrout', 'Rail-to-rail output', 'boolean', NULL, id, 'component'
FROM component_categories WHERE name = 'Op-amps' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'opa_channels', 'Number of channels', 'number', '', id, 'component'
FROM component_categories WHERE name = 'Op-amps' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'opa_zero_drift', 'Zero-drift / auto-zero', 'boolean', NULL, id, 'component'
FROM component_categories WHERE name = 'Op-amps' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'opa_iout', 'Output current (I_out max)', 'number', 'mA', id, 'component'
FROM component_categories WHERE name = 'Op-amps' ON CONFLICT (code) DO NOTHING;


-- ============================================================
-- 21. COMPARATORS
-- ============================================================

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'cmp_vcc_min', 'Min. supply voltage', 'number', 'V', id, 'component'
FROM component_categories WHERE name = 'Comparators' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'cmp_vcc_max', 'Max. supply voltage', 'number', 'V', id, 'component'
FROM component_categories WHERE name = 'Comparators' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'cmp_vos', 'Input offset voltage (V_OS)', 'number', 'mV', id, 'component'
FROM component_categories WHERE name = 'Comparators' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'cmp_td', 'Propagation delay (t_p)', 'number', 'ns', id, 'component'
FROM component_categories WHERE name = 'Comparators' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'cmp_output', 'Output type', 'enum', NULL, id, 'component'
FROM component_categories WHERE name = 'Comparators' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_enum_options (attribute_definition_id, value, sort_order)
SELECT id, 'Open-drain',  0 FROM attribute_definitions WHERE code = 'cmp_output' ON CONFLICT DO NOTHING;
INSERT INTO attribute_enum_options (attribute_definition_id, value, sort_order)
SELECT id, 'Push-pull',   1 FROM attribute_definitions WHERE code = 'cmp_output' ON CONFLICT DO NOTHING;
INSERT INTO attribute_enum_options (attribute_definition_id, value, sort_order)
SELECT id, 'Open-emitter',2 FROM attribute_definitions WHERE code = 'cmp_output' ON CONFLICT DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'cmp_icc', 'Supply current (I_CC)', 'number', 'µA', id, 'component'
FROM component_categories WHERE name = 'Comparators' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'cmp_channels', 'Number of channels', 'number', '', id, 'component'
FROM component_categories WHERE name = 'Comparators' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'cmp_hysteresis', 'Built-in hysteresis', 'number', 'mV', id, 'component'
FROM component_categories WHERE name = 'Comparators' ON CONFLICT (code) DO NOTHING;


-- ============================================================
-- 22. LOGIC ICs
-- ============================================================

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'logic_family', 'Logic family', 'enum', NULL, id, 'component'
FROM component_categories WHERE name = 'Logic ICs' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_enum_options (attribute_definition_id, value, sort_order)
SELECT id, 'HC',    0 FROM attribute_definitions WHERE code = 'logic_family' ON CONFLICT DO NOTHING;
INSERT INTO attribute_enum_options (attribute_definition_id, value, sort_order)
SELECT id, 'HCT',   1 FROM attribute_definitions WHERE code = 'logic_family' ON CONFLICT DO NOTHING;
INSERT INTO attribute_enum_options (attribute_definition_id, value, sort_order)
SELECT id, 'AHC',   2 FROM attribute_definitions WHERE code = 'logic_family' ON CONFLICT DO NOTHING;
INSERT INTO attribute_enum_options (attribute_definition_id, value, sort_order)
SELECT id, 'LVC',   3 FROM attribute_definitions WHERE code = 'logic_family' ON CONFLICT DO NOTHING;
INSERT INTO attribute_enum_options (attribute_definition_id, value, sort_order)
SELECT id, 'ALVC',  4 FROM attribute_definitions WHERE code = 'logic_family' ON CONFLICT DO NOTHING;
INSERT INTO attribute_enum_options (attribute_definition_id, value, sort_order)
SELECT id, 'AVC',   5 FROM attribute_definitions WHERE code = 'logic_family' ON CONFLICT DO NOTHING;
INSERT INTO attribute_enum_options (attribute_definition_id, value, sort_order)
SELECT id, 'LS',    6 FROM attribute_definitions WHERE code = 'logic_family' ON CONFLICT DO NOTHING;
INSERT INTO attribute_enum_options (attribute_definition_id, value, sort_order)
SELECT id, 'ALS',   7 FROM attribute_definitions WHERE code = 'logic_family' ON CONFLICT DO NOTHING;
INSERT INTO attribute_enum_options (attribute_definition_id, value, sort_order)
SELECT id, 'F',     8 FROM attribute_definitions WHERE code = 'logic_family' ON CONFLICT DO NOTHING;
INSERT INTO attribute_enum_options (attribute_definition_id, value, sort_order)
SELECT id, 'FCT',   9 FROM attribute_definitions WHERE code = 'logic_family' ON CONFLICT DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'logic_function', 'Logic function / type', 'text', NULL, id, 'component'
FROM component_categories WHERE name = 'Logic ICs' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'logic_vcc_min', 'Min. supply voltage', 'number', 'V', id, 'component'
FROM component_categories WHERE name = 'Logic ICs' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'logic_vcc_max', 'Max. supply voltage', 'number', 'V', id, 'component'
FROM component_categories WHERE name = 'Logic ICs' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'logic_iol', 'Output sink current (I_OL)', 'number', 'mA', id, 'component'
FROM component_categories WHERE name = 'Logic ICs' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'logic_ioh', 'Output source current (I_OH)', 'number', 'mA', id, 'component'
FROM component_categories WHERE name = 'Logic ICs' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'logic_tpd', 'Propagation delay (t_pd)', 'number', 'ns', id, 'component'
FROM component_categories WHERE name = 'Logic ICs' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'logic_channels', 'Number of gates / bits / channels', 'number', '', id, 'component'
FROM component_categories WHERE name = 'Logic ICs' ON CONFLICT (code) DO NOTHING;


-- ============================================================
-- 23. MICROCONTROLLERS
-- ============================================================

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'mcu_arch', 'CPU architecture', 'text', NULL, id, 'component'
FROM component_categories WHERE name = 'Microcontrollers' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'mcu_cores', 'Number of cores', 'number', '', id, 'component'
FROM component_categories WHERE name = 'Microcontrollers' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'mcu_freq', 'Max. CPU frequency', 'number', 'MHz', id, 'component'
FROM component_categories WHERE name = 'Microcontrollers' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'mcu_flash', 'Flash memory', 'number', 'KB', id, 'component'
FROM component_categories WHERE name = 'Microcontrollers' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'mcu_ram', 'SRAM', 'number', 'KB', id, 'component'
FROM component_categories WHERE name = 'Microcontrollers' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'mcu_eeprom', 'EEPROM', 'number', 'B', id, 'component'
FROM component_categories WHERE name = 'Microcontrollers' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'mcu_vcc_min', 'Min. supply voltage', 'number', 'V', id, 'component'
FROM component_categories WHERE name = 'Microcontrollers' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'mcu_vcc_max', 'Max. supply voltage', 'number', 'V', id, 'component'
FROM component_categories WHERE name = 'Microcontrollers' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'mcu_gpio', 'GPIO count', 'number', '', id, 'component'
FROM component_categories WHERE name = 'Microcontrollers' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'mcu_adc_res', 'ADC resolution', 'number', 'bit', id, 'component'
FROM component_categories WHERE name = 'Microcontrollers' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'mcu_adc_ch', 'ADC channels', 'number', '', id, 'component'
FROM component_categories WHERE name = 'Microcontrollers' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'mcu_dac_ch', 'DAC channels', 'number', '', id, 'component'
FROM component_categories WHERE name = 'Microcontrollers' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'mcu_uart', 'UART count', 'number', '', id, 'component'
FROM component_categories WHERE name = 'Microcontrollers' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'mcu_spi', 'SPI count', 'number', '', id, 'component'
FROM component_categories WHERE name = 'Microcontrollers' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'mcu_i2c', 'I²C count', 'number', '', id, 'component'
FROM component_categories WHERE name = 'Microcontrollers' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'mcu_can', 'CAN count', 'number', '', id, 'component'
FROM component_categories WHERE name = 'Microcontrollers' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'mcu_usb', 'USB (type)', 'text', NULL, id, 'component'
FROM component_categories WHERE name = 'Microcontrollers' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'mcu_timers', 'Timer / PWM channels', 'number', '', id, 'component'
FROM component_categories WHERE name = 'Microcontrollers' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'mcu_icc_run', 'Supply current (run)', 'number', 'mA', id, 'component'
FROM component_categories WHERE name = 'Microcontrollers' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'mcu_icc_sleep', 'Supply current (sleep/stop)', 'number', 'µA', id, 'component'
FROM component_categories WHERE name = 'Microcontrollers' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'mcu_fpu', 'FPU present', 'boolean', NULL, id, 'component'
FROM component_categories WHERE name = 'Microcontrollers' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'mcu_dma', 'DMA channels', 'number', '', id, 'component'
FROM component_categories WHERE name = 'Microcontrollers' ON CONFLICT (code) DO NOTHING;


-- ============================================================
-- 24. FPGAs / CPLDs
-- ============================================================

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'fpga_family', 'Device family / architecture', 'text', NULL, id, 'component'
FROM component_categories WHERE name = 'FPGAs / CPLDs' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'fpga_luts', 'LUTs / Logic elements', 'number', '', id, 'component'
FROM component_categories WHERE name = 'FPGAs / CPLDs' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'fpga_ffs', 'Flip-flops / registers', 'number', '', id, 'component'
FROM component_categories WHERE name = 'FPGAs / CPLDs' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'fpga_bram', 'Block RAM', 'number', 'kbit', id, 'component'
FROM component_categories WHERE name = 'FPGAs / CPLDs' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'fpga_dsp', 'DSP slices / multipliers', 'number', '', id, 'component'
FROM component_categories WHERE name = 'FPGAs / CPLDs' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'fpga_io', 'User I/O pins', 'number', '', id, 'component'
FROM component_categories WHERE name = 'FPGAs / CPLDs' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'fpga_vcore', 'Core supply voltage', 'number', 'V', id, 'component'
FROM component_categories WHERE name = 'FPGAs / CPLDs' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'fpga_pll', 'PLL / MMCM count', 'number', '', id, 'component'
FROM component_categories WHERE name = 'FPGAs / CPLDs' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'fpga_transceivers', 'High-speed transceivers', 'number', '', id, 'component'
FROM component_categories WHERE name = 'FPGAs / CPLDs' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'fpga_config', 'Configuration interface', 'text', NULL, id, 'component'
FROM component_categories WHERE name = 'FPGAs / CPLDs' ON CONFLICT (code) DO NOTHING;


-- ============================================================
-- 25. MEMORY
-- ============================================================

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'mem_type', 'Memory type', 'enum', NULL, id, 'component'
FROM component_categories WHERE name = 'Memory' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_enum_options (attribute_definition_id, value, sort_order)
SELECT id, 'NOR Flash',      0 FROM attribute_definitions WHERE code = 'mem_type' ON CONFLICT DO NOTHING;
INSERT INTO attribute_enum_options (attribute_definition_id, value, sort_order)
SELECT id, 'NAND Flash',     1 FROM attribute_definitions WHERE code = 'mem_type' ON CONFLICT DO NOTHING;
INSERT INTO attribute_enum_options (attribute_definition_id, value, sort_order)
SELECT id, 'EEPROM',         2 FROM attribute_definitions WHERE code = 'mem_type' ON CONFLICT DO NOTHING;
INSERT INTO attribute_enum_options (attribute_definition_id, value, sort_order)
SELECT id, 'SRAM',           3 FROM attribute_definitions WHERE code = 'mem_type' ON CONFLICT DO NOTHING;
INSERT INTO attribute_enum_options (attribute_definition_id, value, sort_order)
SELECT id, 'PSRAM',          4 FROM attribute_definitions WHERE code = 'mem_type' ON CONFLICT DO NOTHING;
INSERT INTO attribute_enum_options (attribute_definition_id, value, sort_order)
SELECT id, 'SDRAM',          5 FROM attribute_definitions WHERE code = 'mem_type' ON CONFLICT DO NOTHING;
INSERT INTO attribute_enum_options (attribute_definition_id, value, sort_order)
SELECT id, 'DDR SDRAM',      6 FROM attribute_definitions WHERE code = 'mem_type' ON CONFLICT DO NOTHING;
INSERT INTO attribute_enum_options (attribute_definition_id, value, sort_order)
SELECT id, 'FRAM',           7 FROM attribute_definitions WHERE code = 'mem_type' ON CONFLICT DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'mem_density', 'Density', 'number', 'Mbit', id, 'component'
FROM component_categories WHERE name = 'Memory' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'mem_interface', 'Interface', 'enum', NULL, id, 'component'
FROM component_categories WHERE name = 'Memory' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_enum_options (attribute_definition_id, value, sort_order)
SELECT id, 'SPI',         0 FROM attribute_definitions WHERE code = 'mem_interface' ON CONFLICT DO NOTHING;
INSERT INTO attribute_enum_options (attribute_definition_id, value, sort_order)
SELECT id, 'Quad-SPI',    1 FROM attribute_definitions WHERE code = 'mem_interface' ON CONFLICT DO NOTHING;
INSERT INTO attribute_enum_options (attribute_definition_id, value, sort_order)
SELECT id, 'I²C',         2 FROM attribute_definitions WHERE code = 'mem_interface' ON CONFLICT DO NOTHING;
INSERT INTO attribute_enum_options (attribute_definition_id, value, sort_order)
SELECT id, 'Parallel',    3 FROM attribute_definitions WHERE code = 'mem_interface' ON CONFLICT DO NOTHING;
INSERT INTO attribute_enum_options (attribute_definition_id, value, sort_order)
SELECT id, 'SD / MMC',    4 FROM attribute_definitions WHERE code = 'mem_interface' ON CONFLICT DO NOTHING;
INSERT INTO attribute_enum_options (attribute_definition_id, value, sort_order)
SELECT id, 'eMMC',        5 FROM attribute_definitions WHERE code = 'mem_interface' ON CONFLICT DO NOTHING;
INSERT INTO attribute_enum_options (attribute_definition_id, value, sort_order)
SELECT id, '1-Wire',      6 FROM attribute_definitions WHERE code = 'mem_interface' ON CONFLICT DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'mem_freq', 'Max. clock frequency', 'number', 'MHz', id, 'component'
FROM component_categories WHERE name = 'Memory' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'mem_vcc', 'Supply voltage', 'number', 'V', id, 'component'
FROM component_categories WHERE name = 'Memory' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'mem_endurance', 'Write endurance cycles', 'number', 'cycles', id, 'component'
FROM component_categories WHERE name = 'Memory' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'mem_retention', 'Data retention', 'number', 'years', id, 'component'
FROM component_categories WHERE name = 'Memory' ON CONFLICT (code) DO NOTHING;


-- ============================================================
-- 26. CRYSTALS / OSCILLATORS
-- ============================================================

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'xtal_freq', 'Nominal frequency', 'number', 'MHz', id, 'component'
FROM component_categories WHERE name = 'Crystals / Oscillators' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'xtal_tolerance', 'Frequency tolerance', 'number', 'ppm', id, 'component'
FROM component_categories WHERE name = 'Crystals / Oscillators' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'xtal_stability', 'Frequency stability over temp.', 'number', 'ppm', id, 'component'
FROM component_categories WHERE name = 'Crystals / Oscillators' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'xtal_cl', 'Load capacitance (C_L)', 'number', 'pF', id, 'component'
FROM component_categories WHERE name = 'Crystals / Oscillators' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'xtal_esr', 'Equivalent series resistance (ESR)', 'number', 'Ω', id, 'component'
FROM component_categories WHERE name = 'Crystals / Oscillators' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'xtal_type', 'Oscillator type', 'enum', NULL, id, 'component'
FROM component_categories WHERE name = 'Crystals / Oscillators' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_enum_options (attribute_definition_id, value, sort_order)
SELECT id, 'Crystal (passive)', 0 FROM attribute_definitions WHERE code = 'xtal_type' ON CONFLICT DO NOTHING;
INSERT INTO attribute_enum_options (attribute_definition_id, value, sort_order)
SELECT id, 'XO',               1 FROM attribute_definitions WHERE code = 'xtal_type' ON CONFLICT DO NOTHING;
INSERT INTO attribute_enum_options (attribute_definition_id, value, sort_order)
SELECT id, 'TCXO',             2 FROM attribute_definitions WHERE code = 'xtal_type' ON CONFLICT DO NOTHING;
INSERT INTO attribute_enum_options (attribute_definition_id, value, sort_order)
SELECT id, 'VCTCXO',           3 FROM attribute_definitions WHERE code = 'xtal_type' ON CONFLICT DO NOTHING;
INSERT INTO attribute_enum_options (attribute_definition_id, value, sort_order)
SELECT id, 'OCXO',             4 FROM attribute_definitions WHERE code = 'xtal_type' ON CONFLICT DO NOTHING;
INSERT INTO attribute_enum_options (attribute_definition_id, value, sort_order)
SELECT id, 'MEMS oscillator',  5 FROM attribute_definitions WHERE code = 'xtal_type' ON CONFLICT DO NOTHING;
INSERT INTO attribute_enum_options (attribute_definition_id, value, sort_order)
SELECT id, 'Ceramic resonator',6 FROM attribute_definitions WHERE code = 'xtal_type' ON CONFLICT DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'xtal_vcc', 'Supply voltage (oscillator)', 'number', 'V', id, 'component'
FROM component_categories WHERE name = 'Crystals / Oscillators' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'xtal_output', 'Output type', 'enum', NULL, id, 'component'
FROM component_categories WHERE name = 'Crystals / Oscillators' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_enum_options (attribute_definition_id, value, sort_order)
SELECT id, 'CMOS',       0 FROM attribute_definitions WHERE code = 'xtal_output' ON CONFLICT DO NOTHING;
INSERT INTO attribute_enum_options (attribute_definition_id, value, sort_order)
SELECT id, 'Clipped sine',1 FROM attribute_definitions WHERE code = 'xtal_output' ON CONFLICT DO NOTHING;
INSERT INTO attribute_enum_options (attribute_definition_id, value, sort_order)
SELECT id, 'LVDS',        2 FROM attribute_definitions WHERE code = 'xtal_output' ON CONFLICT DO NOTHING;
INSERT INTO attribute_enum_options (attribute_definition_id, value, sort_order)
SELECT id, 'LVPECL',      3 FROM attribute_definitions WHERE code = 'xtal_output' ON CONFLICT DO NOTHING;


-- ============================================================
-- 27. INTERFACE ICs
-- ============================================================

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'iface_protocol', 'Protocol / standard', 'text', NULL, id, 'component'
FROM component_categories WHERE name = 'Interface ICs' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'iface_vcc', 'Supply voltage', 'number', 'V', id, 'component'
FROM component_categories WHERE name = 'Interface ICs' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'iface_vio', 'I/O voltage', 'number', 'V', id, 'component'
FROM component_categories WHERE name = 'Interface ICs' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'iface_speed', 'Max. data rate', 'number', 'Mbit/s', id, 'component'
FROM component_categories WHERE name = 'Interface ICs' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'iface_channels', 'Number of channels', 'number', '', id, 'component'
FROM component_categories WHERE name = 'Interface ICs' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'iface_isolation', 'Isolation voltage', 'number', 'V', id, 'component'
FROM component_categories WHERE name = 'Interface ICs' ON CONFLICT (code) DO NOTHING;


-- ============================================================
-- 28. CONNECTORS
-- ============================================================

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'conn_type', 'Connector type / series', 'text', NULL, id, 'component'
FROM component_categories WHERE name = 'Connectors' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'conn_pins', 'Number of pins / positions', 'number', '', id, 'component'
FROM component_categories WHERE name = 'Connectors' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'conn_pitch', 'Pin pitch', 'number', 'mm', id, 'component'
FROM component_categories WHERE name = 'Connectors' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'conn_rows', 'Number of rows', 'number', '', id, 'component'
FROM component_categories WHERE name = 'Connectors' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'conn_current', 'Current rating per pin', 'number', 'A', id, 'component'
FROM component_categories WHERE name = 'Connectors' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'conn_vmax', 'Voltage rating', 'number', 'V', id, 'component'
FROM component_categories WHERE name = 'Connectors' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'conn_mating', 'Mating cycles (durability)', 'number', '', id, 'component'
FROM component_categories WHERE name = 'Connectors' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'conn_orientation', 'Orientation', 'enum', NULL, id, 'component'
FROM component_categories WHERE name = 'Connectors' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_enum_options (attribute_definition_id, value, sort_order)
SELECT id, 'Vertical',         0 FROM attribute_definitions WHERE code = 'conn_orientation' ON CONFLICT DO NOTHING;
INSERT INTO attribute_enum_options (attribute_definition_id, value, sort_order)
SELECT id, 'Right angle',      1 FROM attribute_definitions WHERE code = 'conn_orientation' ON CONFLICT DO NOTHING;
INSERT INTO attribute_enum_options (attribute_definition_id, value, sort_order)
SELECT id, 'SMD vertical',     2 FROM attribute_definitions WHERE code = 'conn_orientation' ON CONFLICT DO NOTHING;
INSERT INTO attribute_enum_options (attribute_definition_id, value, sort_order)
SELECT id, 'SMD right angle',  3 FROM attribute_definitions WHERE code = 'conn_orientation' ON CONFLICT DO NOTHING;
INSERT INTO attribute_enum_options (attribute_definition_id, value, sort_order)
SELECT id, 'Panel mount',      4 FROM attribute_definitions WHERE code = 'conn_orientation' ON CONFLICT DO NOTHING;


-- ============================================================
-- 29. SWITCHES / BUTTONS
-- ============================================================

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'sw_type_desc', 'Switch type', 'enum', NULL, id, 'component'
FROM component_categories WHERE name = 'Switches / Buttons' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_enum_options (attribute_definition_id, value, sort_order)
SELECT id, 'Tactile momentary',  0 FROM attribute_definitions WHERE code = 'sw_type_desc' ON CONFLICT DO NOTHING;
INSERT INTO attribute_enum_options (attribute_definition_id, value, sort_order)
SELECT id, 'Toggle',             1 FROM attribute_definitions WHERE code = 'sw_type_desc' ON CONFLICT DO NOTHING;
INSERT INTO attribute_enum_options (attribute_definition_id, value, sort_order)
SELECT id, 'Slide',              2 FROM attribute_definitions WHERE code = 'sw_type_desc' ON CONFLICT DO NOTHING;
INSERT INTO attribute_enum_options (attribute_definition_id, value, sort_order)
SELECT id, 'DIP / coding',       3 FROM attribute_definitions WHERE code = 'sw_type_desc' ON CONFLICT DO NOTHING;
INSERT INTO attribute_enum_options (attribute_definition_id, value, sort_order)
SELECT id, 'Rotary',             4 FROM attribute_definitions WHERE code = 'sw_type_desc' ON CONFLICT DO NOTHING;
INSERT INTO attribute_enum_options (attribute_definition_id, value, sort_order)
SELECT id, 'Keylock',            5 FROM attribute_definitions WHERE code = 'sw_type_desc' ON CONFLICT DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'sw_current_rating', 'Current rating', 'number', 'A', id, 'component'
FROM component_categories WHERE name = 'Switches / Buttons' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'sw_voltage_rating', 'Voltage rating', 'number', 'V', id, 'component'
FROM component_categories WHERE name = 'Switches / Buttons' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'sw_life', 'Mechanical life', 'number', 'cycles', id, 'component'
FROM component_categories WHERE name = 'Switches / Buttons' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'sw_actuation', 'Actuation force', 'number', 'gf', id, 'component'
FROM component_categories WHERE name = 'Switches / Buttons' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'sw_poles', 'Poles × throws (e.g. SPDT)', 'text', NULL, id, 'component'
FROM component_categories WHERE name = 'Switches / Buttons' ON CONFLICT (code) DO NOTHING;


-- ============================================================
-- 30. FUSES / PROTECTION
-- ============================================================

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'fuse_in', 'Rated current', 'number', 'A', id, 'component'
FROM component_categories WHERE name = 'Fuses / Protection' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'fuse_vmax', 'Voltage rating', 'number', 'V', id, 'component'
FROM component_categories WHERE name = 'Fuses / Protection' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'fuse_type', 'Fuse type', 'enum', NULL, id, 'component'
FROM component_categories WHERE name = 'Fuses / Protection' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_enum_options (attribute_definition_id, value, sort_order)
SELECT id, 'Fast-blow (F)',    0 FROM attribute_definitions WHERE code = 'fuse_type' ON CONFLICT DO NOTHING;
INSERT INTO attribute_enum_options (attribute_definition_id, value, sort_order)
SELECT id, 'Slow-blow (T)',    1 FROM attribute_definitions WHERE code = 'fuse_type' ON CONFLICT DO NOTHING;
INSERT INTO attribute_enum_options (attribute_definition_id, value, sort_order)
SELECT id, 'Very fast (FF)',   2 FROM attribute_definitions WHERE code = 'fuse_type' ON CONFLICT DO NOTHING;
INSERT INTO attribute_enum_options (attribute_definition_id, value, sort_order)
SELECT id, 'PTC resettable',   3 FROM attribute_definitions WHERE code = 'fuse_type' ON CONFLICT DO NOTHING;
INSERT INTO attribute_enum_options (attribute_definition_id, value, sort_order)
SELECT id, 'Polyfuse',         4 FROM attribute_definitions WHERE code = 'fuse_type' ON CONFLICT DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'fuse_int_time', 'Interrupting rating (kA)', 'number', 'kA', id, 'component'
FROM component_categories WHERE name = 'Fuses / Protection' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'fuse_hold', 'Hold current (PTC)', 'number', 'A', id, 'component'
FROM component_categories WHERE name = 'Fuses / Protection' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'fuse_trip', 'Trip current (PTC)', 'number', 'A', id, 'component'
FROM component_categories WHERE name = 'Fuses / Protection' ON CONFLICT (code) DO NOTHING;


-- ============================================================
-- 31. SENSORS
-- ============================================================

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'sens_type', 'Sensor type', 'text', NULL, id, 'component'
FROM component_categories WHERE name = 'Sensors' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'sens_range', 'Measurement range', 'text', NULL, id, 'component'
FROM component_categories WHERE name = 'Sensors' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'sens_accuracy', 'Accuracy / resolution', 'text', NULL, id, 'component'
FROM component_categories WHERE name = 'Sensors' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'sens_interface', 'Output / interface', 'text', NULL, id, 'component'
FROM component_categories WHERE name = 'Sensors' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'sens_vcc', 'Supply voltage', 'number', 'V', id, 'component'
FROM component_categories WHERE name = 'Sensors' ON CONFLICT (code) DO NOTHING;

INSERT INTO attribute_definitions (code, label, data_type, unit, category_id, subject)
SELECT 'sens_icc', 'Supply current', 'number', 'mA', id, 'component'
FROM component_categories WHERE name = 'Sensors' ON CONFLICT (code) DO NOTHING;


-- ============================================================
-- Done
-- ============================================================
