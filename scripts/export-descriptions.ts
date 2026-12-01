import { readFileSync, writeFileSync } from "fs";

const d = JSON.parse(readFileSync("catalog-dump.json", "utf8"));
const rows = d.components.map((c: { id: number; mpn: string; category: string; description: string }) => ({
  id: c.id,
  mpn: c.mpn,
  category: c.category,
  descriptionRu: c.description,
}));
writeFileSync("catalog-descriptions-ru.json", JSON.stringify(rows, null, 2), "utf8");
console.log(rows.length);