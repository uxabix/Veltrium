import { readFileSync, readdirSync } from "fs";
import path from "path";

const index = JSON.parse(readFileSync("catalog-index.json", "utf8")) as { id: number; mpn: string }[];
const dir = path.join(process.cwd(), "scripts", "curated");
const ids = new Set<number>();
for (const file of readdirSync(dir).filter((f) => f.endsWith("-updates.json"))) {
  const rows = JSON.parse(readFileSync(path.join(dir, file), "utf8")) as { id: number }[];
  for (const r of rows) ids.add(r.id);
}
const missing = index.filter((r) => !ids.has(r.id));
console.log("not in curated files:", missing);