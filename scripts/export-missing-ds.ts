import { readFileSync, writeFileSync } from "fs";

const d = JSON.parse(readFileSync("catalog-dump.json", "utf8"));
const missing = d.components
  .filter((c: { datasheetUrl: string | null }) => !c.datasheetUrl)
  .map((c: { mpn: string; name: string; category: string; manufacturer: string }) => ({
    mpn: c.mpn,
    name: c.name,
    cat: c.category,
    mfr: c.manufacturer,
  }));
writeFileSync("missing-ds.json", JSON.stringify(missing, null, 2), "utf8");
console.log("missing", missing.length);