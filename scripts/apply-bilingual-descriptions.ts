import { readFileSync } from "fs";
import path from "path";
import { eq } from "drizzle-orm";
import { createDatabase } from "../src/db/client";
import { components } from "../src/db/schema";
import { getComponent, updateComponent } from "../src/server/catalog";

export function bilingualDescription(english: string, russian: string): string {
  const en = english.trim();
  const ru = russian.trim();
  if (!en) return ru;
  if (!ru) return en;
  if (en === ru) return en;
  return `${en}\n\n${ru}`;
}

/** Strip a leading English block if description already bilingual (EN then RU). */
export function splitBilingual(text: string): { en: string; ru: string } {
  const t = text.trim();
  const cyr = t.search(/[А-Яа-яЁё]/);
  if (cyr <= 0) return { en: "", ru: t };
  const before = t.slice(0, cyr).trim();
  const after = t.slice(cyr).trim();
  if (before.length > 40 && after.length > 20) return { en: before.replace(/\n{2,}$/, "").trim(), ru: after };
  return { en: "", ru: t };
}

async function main() {
  const enPath = path.join(process.cwd(), "scripts", "curated", "description-en-by-id.json");
  const ruPath = path.join(process.cwd(), "catalog-descriptions-ru.json");
  const enRows = JSON.parse(readFileSync(enPath, "utf8")) as { id: number; descriptionEn: string }[];
  const ruRows = JSON.parse(readFileSync(ruPath, "utf8")) as { id: number; descriptionRu: string }[];
  const enById = new Map(enRows.map((r) => [r.id, r.descriptionEn]));
  const ruById = new Map(ruRows.map((r) => [r.id, r.descriptionRu]));

  const db = await createDatabase();
  const all = await db.select({ id: components.id }).from(components);

  let n = 0;
  for (const { id } of all) {
    const en = enById.get(id) ?? "";
    let ru = ruById.get(id) ?? "";
    const [comp] = await db.select().from(components).where(eq(components.id, id));
    if (!comp) continue;
    if (!ru) {
      const split = splitBilingual(comp.description);
      ru = split.ru || comp.description;
    }
    const merged = bilingualDescription(en, ru);
    if (merged === comp.description.trim()) continue;
    const full = await getComponent(db, id);
    if (!full) continue;
    await updateComponent(db, id, {
      categoryId: comp.categoryId != null ? String(comp.categoryId) : "",
      manufacturer: comp.manufacturer,
      manufacturerPartNumber: comp.manufacturerPartNumber,
      name: comp.name,
      description: merged,
      datasheetUrl: comp.datasheetUrl ?? "",
      imageUrl: comp.imageUrl ?? "",
      notes: comp.notes,
      supplierName: comp.supplierName,
      supplierUrl: comp.supplierUrl ?? "",
      supplierPartNumber: comp.supplierPartNumber,
      lifecycle: comp.lifecycle as "active" | "archived",
      version: full.version,
    });
    n++;
  }
  console.log("updated", n, "descriptions");
}

if (process.argv[1]?.includes("apply-bilingual-descriptions")) {
  main().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}