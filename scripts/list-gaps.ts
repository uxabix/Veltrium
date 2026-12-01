import { readFileSync } from "fs";

const d = JSON.parse(readFileSync("catalog-dump.json", "utf8"));
for (const c of d.components) {
  const a = c.attributes;
  if (!a.package) console.log("no pkg", c.mpn);
  if (!a.authenticity) console.log("no auth", c.mpn);
  if (!a.source && !c.supplierName) console.log("no src", c.mpn);
}