type SpecMap = Record<string, Record<string, string>>;

const NPN: SpecMap = {
  "2N3904": { npn_vceo: "40", npn_ic: "0.2", npn_hfe_min: "100", npn_hfe_max: "300", npn_ft: "300", npn_pd: "0.625" },
  "2N3906": { pnp_vceo: "40", pnp_ic: "0.2", pnp_hfe_min: "100", pnp_hfe_max: "300", pnp_ft: "250", pnp_pd: "0.625" },
  "2N2222": { npn_vceo: "40", npn_ic: "0.6", npn_hfe_min: "35", npn_hfe_max: "300", npn_ft: "300", npn_pd: "0.5" },
  "2N2907A": { pnp_vceo: "60", pnp_ic: "0.6", pnp_hfe_min: "100", pnp_hfe_max: "300", pnp_ft: "200", pnp_pd: "0.4" },
  "2N5401": { pnp_vceo: "150", pnp_ic: "0.5", pnp_hfe_min: "40", pnp_hfe_max: "300", pnp_ft: "100", pnp_pd: "0.625" },
  "2N5551": { npn_vceo: "160", npn_ic: "0.6", npn_hfe_min: "50", npn_hfe_max: "200", npn_ft: "100", npn_pd: "0.625" },
  BC547: { npn_vceo: "45", npn_ic: "0.1", npn_hfe_min: "110", npn_hfe_max: "800", npn_ft: "300", npn_pd: "0.5" },
  BC557: { pnp_vceo: "45", pnp_ic: "0.1", pnp_hfe_min: "110", pnp_hfe_max: "800", pnp_ft: "100", pnp_pd: "0.5" },
  BC337: { npn_vceo: "45", npn_ic: "0.8", npn_hfe_min: "100", npn_hfe_max: "630", npn_ft: "100", npn_pd: "0.625" },
  BC327: { pnp_vceo: "45", pnp_ic: "0.8", pnp_hfe_min: "100", pnp_hfe_max: "630", pnp_ft: "50", pnp_pd: "0.625" },
  S8050: { npn_vceo: "25", npn_ic: "1.5", npn_hfe_min: "40", npn_hfe_max: "400", npn_ft: "100", npn_pd: "1" },
  S8550: { pnp_vceo: "25", pnp_ic: "1.5", pnp_hfe_min: "40", pnp_hfe_max: "400", pnp_ft: "100", pnp_pd: "1" },
  S9013: { npn_vceo: "25", npn_ic: "0.5", npn_hfe_min: "64", npn_hfe_max: "202", npn_ft: "150", npn_pd: "0.625" },
  S9012: { pnp_vceo: "25", pnp_ic: "0.5", pnp_hfe_min: "64", pnp_hfe_max: "202", pnp_ft: "150", pnp_pd: "0.625" },
  S9014: { npn_vceo: "45", npn_ic: "0.1", npn_hfe_min: "60", npn_hfe_max: "1000", npn_ft: "150", npn_pd: "0.4" },
  S9015: { pnp_vceo: "45", pnp_ic: "0.1", pnp_hfe_min: "60", pnp_hfe_max: "1000", pnp_ft: "150", pnp_pd: "0.4" },
  S9018: { npn_vceo: "15", npn_ic: "0.05", npn_hfe_min: "28", npn_hfe_max: "198", npn_ft: "600", npn_pd: "0.4" },
  TIP41C: { npn_vceo: "100", npn_ic: "6", npn_hfe_min: "15", npn_hfe_max: "75", npn_pd: "65" },
  TIP42C: { pnp_vceo: "100", pnp_ic: "6", pnp_hfe_min: "15", pnp_hfe_max: "75", pnp_pd: "65" },
  BD139: { npn_vceo: "80", npn_ic: "1.5", npn_hfe_min: "25", npn_hfe_max: "250", npn_pd: "12.5" },
  BD140: { pnp_vceo: "80", pnp_ic: "1.5", pnp_hfe_min: "25", pnp_hfe_max: "250", pnp_pd: "12.5" },
  MMBT3904: { npn_vceo: "40", npn_ic: "0.2", npn_hfe_min: "100", npn_hfe_max: "300", npn_ft: "300", npn_pd: "0.35" },
  MMBT3906: { pnp_vceo: "40", pnp_ic: "0.2", pnp_hfe_min: "100", pnp_hfe_max: "300", pnp_ft: "250", pnp_pd: "0.35" },
  MMBT2222: { npn_vceo: "40", npn_ic: "0.6", npn_hfe_min: "35", npn_hfe_max: "300", npn_ft: "300", npn_pd: "0.35" },
  MMBT2907: { pnp_vceo: "60", pnp_ic: "0.6", pnp_hfe_min: "100", pnp_hfe_max: "300", pnp_ft: "200", pnp_pd: "0.35" },
  MMBT5551: { npn_vceo: "160", npn_ic: "0.6", npn_hfe_min: "50", npn_hfe_max: "200", npn_ft: "100", npn_pd: "0.35" },
  MMBT5401: { pnp_vceo: "150", pnp_ic: "0.5", pnp_hfe_min: "40", pnp_hfe_max: "300", pnp_ft: "100", pnp_pd: "0.35" },
  MMBT4403: { pnp_vceo: "40", pnp_ic: "0.6", pnp_hfe_min: "100", pnp_hfe_max: "300", pnp_ft: "150", pnp_pd: "0.35" },
  BC817: { npn_vceo: "45", npn_ic: "0.5", npn_hfe_min: "100", npn_hfe_max: "630", npn_ft: "150", npn_pd: "0.35" },
  BC807: { pnp_vceo: "45", pnp_ic: "0.5", pnp_hfe_min: "100", pnp_hfe_max: "630", pnp_ft: "100", pnp_pd: "0.35" },
  C1815: { npn_vceo: "50", npn_ic: "0.15", npn_hfe_min: "70", npn_hfe_max: "400", npn_ft: "80", npn_pd: "0.4" },
  C945: { npn_vceo: "50", npn_ic: "0.15", npn_hfe_min: "70", npn_hfe_max: "300", npn_ft: "150", npn_pd: "0.4" },
  A1015: { pnp_vceo: "50", pnp_ic: "0.15", pnp_hfe_min: "70", pnp_hfe_max: "400", pnp_ft: "80", pnp_pd: "0.4" },
  D882: { npn_vceo: "40", npn_ic: "3", npn_hfe_min: "60", npn_hfe_max: "400", npn_ft: "3", npn_pd: "10" },
  B772: { pnp_vceo: "30", pnp_ic: "3", pnp_hfe_min: "60", pnp_hfe_max: "400", pnp_ft: "3", pnp_pd: "10" },
  BD235: { npn_vceo: "80", npn_ic: "1.5", npn_hfe_min: "25", npn_hfe_max: "250", npn_pd: "12.5" },
  BD236: { pnp_vceo: "80", pnp_ic: "1.5", pnp_hfe_min: "25", pnp_hfe_max: "250", pnp_pd: "12.5" },
  BD237: { npn_vceo: "100", npn_ic: "2", npn_hfe_min: "25", npn_hfe_max: "250", npn_pd: "20" },
  BD238: { pnp_vceo: "80", pnp_ic: "2", pnp_hfe_min: "25", pnp_hfe_max: "250", pnp_pd: "20" },
  BD136: { pnp_vceo: "45", pnp_ic: "1.5", pnp_hfe_min: "25", pnp_hfe_max: "250", pnp_pd: "12.5" },
  BD438: { pnp_vceo: "45", pnp_ic: "4", pnp_hfe_min: "25", pnp_hfe_max: "250", pnp_pd: "20" },
  D669: { npn_vceo: "120", npn_ic: "1.5", npn_hfe_min: "40", npn_hfe_max: "250", npn_ft: "4", npn_pd: "12.5" },
  B649: { pnp_vceo: "120", pnp_ic: "1.5", pnp_hfe_min: "40", pnp_hfe_max: "250", pnp_ft: "4", pnp_pd: "12.5" },
  "13003": { npn_vceo: "400", npn_ic: "1.5", npn_hfe_min: "5", npn_hfe_max: "40", npn_pd: "1" },
  "13007": { npn_vceo: "700", npn_ic: "8", npn_hfe_min: "10", npn_hfe_max: "40", npn_pd: "1.5" },
  A42: { npn_vceo: "50", npn_ic: "0.1", npn_hfe_min: "40", npn_hfe_max: "300", npn_ft: "200", npn_pd: "0.4" },
  A92: { pnp_vceo: "50", pnp_ic: "0.1", pnp_hfe_min: "40", pnp_hfe_max: "300", pnp_ft: "150", pnp_pd: "0.4" },
  C1623: { npn_vceo: "50", npn_ic: "0.1", npn_hfe_min: "40", npn_hfe_max: "400", npn_ft: "600", npn_pd: "0.4" },
  BU3150: { npn_vceo: "130", npn_ic: "1", npn_hfe_min: "40", npn_hfe_max: "200", npn_pd: "1" },
  KT605BM: { npn_vceo: "400", npn_ic: "3", npn_hfe_min: "20", npn_hfe_max: "80", npn_pd: "25" },
};

const DIODE_RECT: SpecMap = {
  "1N4007": { diode_vf: "1.1", diode_vr: "1000", diode_if: "1" },
  "1N4148": { diode_vf: "0.72", diode_vr: "100", diode_if: "0.2", diode_trr: "4" },
  "1N5399": { diode_vf: "1.0", diode_vr: "1000", diode_if: "1.5" },
  "1N5408": { diode_vf: "1.0", diode_vr: "1000", diode_if: "3" },
  FR107: { diode_vf: "1.3", diode_vr: "1000", diode_if: "1", diode_trr: "500" },
  FR207: { diode_vf: "1.3", diode_vr: "1000", diode_if: "2", diode_trr: "500" },
  "10A10": { diode_vf: "0.95", diode_vr: "1000", diode_if: "10" },
};

const DIODE_SCHOTTKY: SpecMap = {
  "1N5819": { schottky_vf: "0.45", schottky_vr: "40", schottky_if: "1" },
  "1N5822": { schottky_vf: "0.525", schottky_vr: "40", schottky_if: "3" },
  SS14: { schottky_vf: "0.55", schottky_vr: "40", schottky_if: "1" },
  BAT54A: { schottky_vf: "0.24", schottky_vr: "30", schottky_if: "0.2", schottky_config: "Dual common anode" },
  BAT54S: { schottky_vf: "0.24", schottky_vr: "30", schottky_if: "0.2", schottky_config: "Dual common cathode" },
  MBR30100CT: { schottky_vf: "0.74", schottky_vr: "100", schottky_if: "30", schottky_config: "Dual common cathode" },
};

const MOS_N: SpecMap = {
  IRFZ44N: { nmos_vds: "55", nmos_id: "49", nmos_rdson: "17.5", nmos_vgsth: "2", nmos_rdson_vgs: "10" },
  IRLZ44N: { nmos_vds: "55", nmos_id: "47", nmos_rdson: "22", nmos_vgsth: "1.5", nmos_rdson_vgs: "5" },
  IRF3205: { nmos_vds: "55", nmos_id: "110", nmos_rdson: "8", nmos_vgsth: "2", nmos_rdson_vgs: "10" },
  IRLB3034: { nmos_vds: "40", nmos_id: "195", nmos_rdson: "1.4", nmos_vgsth: "1.5", nmos_rdson_vgs: "5" },
  IRLR7843: { nmos_vds: "30", nmos_id: "161", nmos_rdson: "2.8", nmos_vgsth: "1.5", nmos_rdson_vgs: "5" },
  IRPF460: { nmos_vds: "500", nmos_id: "20", nmos_rdson: "270", nmos_vgsth: "4", nmos_rdson_vgs: "10" },
  AO3400: { nmos_vds: "30", nmos_id: "5.7", nmos_rdson: "26", nmos_vgsth: "1.4", nmos_rdson_vgs: "4.5" },
};

const MOS_P: SpecMap = {
  IRF9540N: { pmos_vds: "100", pmos_id: "19", pmos_rdson: "200", pmos_vgsth: "4" },
  IRF4905: { pmos_vds: "55", pmos_id: "74", pmos_rdson: "20", pmos_vgsth: "2" },
  AO3401: { pmos_vds: "30", pmos_id: "4.2", pmos_rdson: "50", pmos_vgsth: "1.3" },
  SUD50P06: { pmos_vds: "60", pmos_id: "50", pmos_rdson: "6", pmos_vgsth: "1.5" },
};

export function extraSpecs(
  coreKey: string,
  category: string | null,
  existing: Record<string, string | boolean | null | undefined>,
): Record<string, string> {
  const key = coreKey.replace(/[^A-Z0-9]/gi, "").toUpperCase();
  const add: Record<string, string> = {};

  const aliases: Record<string, string> = {
    "9012": "S9012",
    "9013": "S9013",
    SS8050: "S8050",
    SS8550: "S8550",
    "1300343": "13003",
    "13003B": "13003",
    KT605BMКТ605БМDATECODE86: "KT605BM",
  };

  const pick = (table: SpecMap) => {
    const resolved = aliases[key] ?? key;
    const row = table[resolved] ?? table[resolved.replace(/[AB]$/, "")];
    if (!row) return;
    for (const [code, value] of Object.entries(row)) {
      if (existing[code] == null || existing[code] === "") add[code] = value;
    }
  };

  if (category?.startsWith("BJTs (NPN)")) pick(NPN);
  else if (category?.startsWith("BJTs (PNP)")) pick(NPN);
  else if (category === "Rectifier diodes") pick(DIODE_RECT);
  else if (category === "Schottky diodes") pick(DIODE_SCHOTTKY);
  else if (category === "MOSFETs (N-channel)") pick(MOS_N);
  else if (category === "MOSFETs (P-channel)") pick(MOS_P);

  if (!existing.temp_min && (category?.startsWith("BJTs") || category?.includes("MOSFET"))) {
    add.temp_min = "-55";
  }
  if (!existing.temp_max && category?.startsWith("BJTs")) {
    add.temp_max = "150";
  }
  if (!existing.temp_max && category?.includes("MOSFET")) {
    add.temp_max = "175";
  }

  return add;
}