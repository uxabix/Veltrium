import { readFileSync } from "fs";

const d = JSON.parse(readFileSync("catalog-dump.json", "utf8"));
let noHfe = 0;
let total = 0;
for (const c of d.components) {
  if (!c.category?.startsWith("BJTs")) continue;
  total++;
  const a = c.attributes;
  const has =
    (c.category.includes("NPN") && a.npn_hfe_min) || (c.category.includes("PNP") && a.pnp_hfe_min);
  if (!has) {
    noHfe++;
    console.log("missing hfe:", c.mpn);
  }
}
console.log({ total, noHfe });