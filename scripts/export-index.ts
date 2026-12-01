import { readFileSync, writeFileSync } from "fs";

const d = JSON.parse(readFileSync("catalog-dump.json", "utf8"));
const index = d.components.map((c: { id: number; mpn: string; name: string; category: string }) => ({
  id: c.id,
  mpn: c.mpn || c.name,
  name: c.name,
  category: c.category,
}));
index.sort((a: { category: string; mpn: string }, b: { category: string; mpn: string }) =>
  a.category.localeCompare(b.category) || a.mpn.localeCompare(b.mpn),
);
writeFileSync("catalog-index.json", JSON.stringify(index, null, 2), "utf8");
const byCat: Record<string, number> = {};
for (const row of index) byCat[row.category] = (byCat[row.category] ?? 0) + 1;
console.log(byCat);