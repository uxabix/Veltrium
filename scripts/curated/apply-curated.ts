/**
 * Applies hand-curated per-component updates (full attribute overwrite + description).
 * JSON files in scripts/curated/*.json — arrays of { id, description?, attributes? }
 */
import { readFileSync, readdirSync } from "fs";
import path from "path";
import { eq } from "drizzle-orm";
import { createDatabase } from "../../src/db/client";
import { attributeDefinitions, components } from "../../src/db/schema";
import { getComponent, listCategories, saveComponentAttributes, updateComponent } from "../../src/server/catalog";
import {
  bilingualDescription,
  splitBilingual,
} from "../apply-bilingual-descriptions";

type CuratedRow = {
  id: number;
  description?: string;
  descriptionEn?: string;
  category?: string;
  attributes?: Record<string, string>;
};

const __dirname = path.join(process.cwd(), "scripts", "curated");

async function main() {
  const dir = __dirname;
  const files = readdirSync(dir).filter((f) => f.endsWith("-updates.json"));
  const rows: CuratedRow[] = [];
  for (const file of files) {
    const chunk = JSON.parse(readFileSync(path.join(dir, file), "utf8")) as CuratedRow[];
    rows.push(...chunk);
  }
  if (rows.length === 0) {
    console.log("No *-updates.json files found in", dir);
    return;
  }

  const db = await createDatabase();
  const categories = await listCategories(db);
  const catByName = new Map(categories.map((c) => [c.name, c.id]));
  const enPath = path.join(dir, "description-en-by-id.json");
  const enById = new Map<number, string>();
  try {
    const enRows = JSON.parse(readFileSync(enPath, "utf8")) as { id: number; descriptionEn: string }[];
    for (const r of enRows) enById.set(r.id, r.descriptionEn);
  } catch {
  }
  const defs = await db.select().from(attributeDefinitions).where(eq(attributeDefinitions.subject, "component"));
  const defByCode = new Map(defs.map((d) => [d.code, d.id]));

  let ok = 0;
  for (const row of rows) {
    const [comp] = await db.select().from(components).where(eq(components.id, row.id));
    if (!comp) {
      console.warn("skip missing id", row.id);
      continue;
    }
    const full = await getComponent(db, row.id);
    if (!full) continue;

    let version = comp.version;
  const categoryId =
      row.category && catByName.get(row.category) ? catByName.get(row.category)! : comp.categoryId;

    let mergedDescription = comp.description;
    if (row.description || row.descriptionEn) {
      const split = splitBilingual(row.description ?? comp.description);
      const ru = split.ru || row.description || "";
      const en = row.descriptionEn ?? enById.get(row.id) ?? split.en;
      mergedDescription = bilingualDescription(en, ru);
    }
    const descriptionChanged = mergedDescription.trim() !== comp.description.trim();
    const categoryChanged = categoryId !== comp.categoryId;
    if (descriptionChanged || categoryChanged) {
      const updated = await updateComponent(db, row.id, {
        categoryId: categoryId != null ? String(categoryId) : "",
        manufacturer: comp.manufacturer,
        manufacturerPartNumber: comp.manufacturerPartNumber,
        name: comp.name,
        description: mergedDescription,
        datasheetUrl: comp.datasheetUrl ?? "",
        imageUrl: comp.imageUrl ?? "",
        notes: comp.notes,
        supplierName: comp.supplierName,
        supplierUrl: comp.supplierUrl ?? "",
        supplierPartNumber: comp.supplierPartNumber,
        lifecycle: comp.lifecycle as "active" | "archived",
        version,
      });
      version = updated.version;
    }

    if (row.attributes && Object.keys(row.attributes).length) {
      const entries = Object.entries(row.attributes)
        .map(([code, value]) => {
          const definitionId = defByCode.get(code);
          return definitionId ? { definitionId, value: String(value) } : null;
        })
        .filter((e): e is { definitionId: number; value: string } => e !== null);
      if (entries.length) await saveComponentAttributes(db, row.id, version, entries);
    }
    ok++;
  }
  console.log("applied", ok, "/", rows.length);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});