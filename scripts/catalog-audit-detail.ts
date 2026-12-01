import { readFileSync } from "fs";

type Comp = {
  mpn: string;
  name: string;
  category: string | null;
  datasheetUrl: string | null;
  description: string;
  attributes: Record<string, string | boolean | null>;
};

const d = JSON.parse(readFileSync("catalog-dump.json", "utf8"));
const comps: Comp[] = d.components;

const byCat: Record<string, number> = {};
for (const c of comps) {
  const cat = c.category ?? "?";
  byCat[cat] = (byCat[cat] ?? 0) + 1;
}
console.log("By category:", byCat);

const noDsByCat: Record<string, number> = {};
for (const c of comps.filter((x) => !x.datasheetUrl)) {
  const cat = c.category ?? "?";
  noDsByCat[cat] = (noDsByCat[cat] ?? 0) + 1;
}
console.log("\nMissing datasheet by category:", noDsByCat);

const badDesc = comps.filter(
  (c) =>
    /^(Package:|Type:|Key specs:)/i.test(c.description) ||
    /Description:/i.test(c.description) ||
    c.description.length < 40,
);
console.log("\nLikely bad descriptions:", badDesc.length);
console.log(
  "Samples:",
  badDesc.slice(0, 8).map((c) => ({ mpn: c.mpn, len: c.description.length, start: c.description.slice(0, 60) })),
);

const pkgIssues = comps.filter((c) => {
  const pkg = String(c.attributes.package ?? "");
  return /dev board|module|Through hole|DIP[^-\d]|SOIC[^-\d]/i.test(pkg);
});
console.log("\nNon-canonical packages:", pkgIssues.length, pkgIssues.slice(0, 15).map((c) => ({ mpn: c.mpn, pkg: c.attributes.package })));