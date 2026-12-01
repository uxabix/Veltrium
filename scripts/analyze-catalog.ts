import { readFileSync } from "fs";

const d = JSON.parse(readFileSync("catalog-dump.json", "utf8"));
const comps = d.components as Array<Record<string, unknown>>;
const missingDs = comps.filter((c) => !c.datasheetUrl).length;
const missingPkg = comps.filter((c) => !(c.attributes as Record<string, unknown>)?.package).length;
const missingAuth = comps.filter((c) => !(c.attributes as Record<string, unknown>)?.authenticity).length;
const missingSrc = comps.filter((c) => !(c.attributes as Record<string, unknown>)?.source && !c.supplierName).length;
const noCat = comps.filter((c) => !c.category).length;
console.log({ total: d.count, missingDs, missingPkg, missingAuth, missingSrc, noCat });
const ex = comps.find((c) => String(c.mpn).includes("NE555"));
console.log("\nNE555 sample:\n", JSON.stringify(ex, null, 2));