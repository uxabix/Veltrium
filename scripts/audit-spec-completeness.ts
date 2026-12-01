import { readFileSync, writeFileSync } from "fs";

type Comp = {
  id: number;
  mpn: string;
  name: string;
  category: string;
  description: string;
  attributes: Record<string, string | boolean | null>;
};

const REQUIRED: Record<string, string[]> = {
  "BJTs (NPN)": [
    "package",
    "authenticity",
    "source",
    "npn_vceo",
    "npn_vcbo",
    "npn_vebo",
    "npn_ic",
    "npn_icpeak",
    "npn_pd",
    "npn_hfe_min",
    "npn_hfe_max",
    "npn_ft",
    "npn_vcesat",
    "npn_rthja",
    "temp_min",
    "temp_max",
  ],
  "BJTs (PNP)": [
    "package",
    "authenticity",
    "source",
    "pnp_vceo",
    "pnp_vcbo",
    "pnp_vebo",
    "pnp_ic",
    "pnp_icpeak",
    "pnp_pd",
    "pnp_hfe_min",
    "pnp_hfe_max",
    "pnp_ft",
    "pnp_vcesat",
    "pnp_rthja",
    "temp_min",
    "temp_max",
  ],
  "Rectifier diodes": [
    "package",
    "authenticity",
    "source",
    "diode_vf",
    "diode_vr",
    "diode_if",
    "diode_trr",
    "diode_pd",
    "temp_min",
    "temp_max",
  ],
  "Schottky diodes": [
    "package",
    "authenticity",
    "source",
    "schottky_vf",
    "schottky_vr",
    "schottky_if",
    "schottky_pd",
    "temp_min",
    "temp_max",
  ],
  "MOSFETs (N-channel)": [
    "package",
    "authenticity",
    "source",
    "nmos_vds",
    "nmos_vgs",
    "nmos_vgsth",
    "nmos_rdson",
    "nmos_rdson_vgs",
    "nmos_id",
    "nmos_pd",
    "nmos_rthja",
    "temp_min",
    "temp_max",
  ],
  "MOSFETs (P-channel)": [
    "package",
    "authenticity",
    "source",
    "pmos_vds",
    "pmos_vgsth",
    "pmos_rdson",
    "pmos_id",
    "pmos_pd",
    "temp_min",
    "temp_max",
  ],
};

const GENERIC_CLOSING = /In the lab, keep a handful|Pick logic-level parts when|Most of these boards are wiring|Match reverse voltage to your rail/i;

const d = JSON.parse(readFileSync("catalog-dump.json", "utf8"));
const comps: Comp[] = d.components;
const gaps: Array<{ id: number; mpn: string; category: string; missing: string[]; genericDesc: boolean }> = [];

for (const c of comps) {
  const req = REQUIRED[c.category];
  const missing: string[] = [];
  if (req) {
    for (const code of req) {
      const v = c.attributes[code];
      if (v == null || v === "") missing.push(code);
    }
  }
  const genericDesc = GENERIC_CLOSING.test(c.description) || c.description.length < 80;
  if (missing.length || genericDesc) {
    gaps.push({ id: c.id, mpn: c.mpn || c.name, category: c.category, missing, genericDesc });
  }
}

const byMissing: Record<string, number> = {};
for (const g of gaps) {
  for (const m of g.missing) byMissing[m] = (byMissing[m] ?? 0) + 1;
}
console.log("components with gaps:", gaps.length, "/", comps.length);
console.log("top missing fields:", Object.entries(byMissing).sort((a, b) => b[1] - a[1]).slice(0, 15));
console.log("generic/short descriptions:", gaps.filter((g) => g.genericDesc).length);

writeFileSync("catalog-spec-gaps.json", JSON.stringify(gaps, null, 2), "utf8");
console.log("wrote catalog-spec-gaps.json");