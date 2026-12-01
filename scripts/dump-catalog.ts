import { createDatabase } from "../src/db/client";
import { applyMigrations } from "../src/db/migrate";
import { components, componentCategories, componentAttributeValues, attributeDefinitions } from "../src/db/schema";
import { eq, asc } from "drizzle-orm";
import { writeFileSync } from "fs";

async function main() {
  const db = await createDatabase();
  await applyMigrations(db);
  const cats = await db.select().from(componentCategories);
  const catMap = new Map(cats.map((c) => [c.id, c.name]));
  const rows = await db.select().from(components).orderBy(asc(components.manufacturerPartNumber));
  const defs = await db.select().from(attributeDefinitions);
  const defMap = new Map(defs.map((d) => [d.id, { code: d.code, label: d.label }]));
  const out = [];
  for (const r of rows) {
    const attrs = await db.select().from(componentAttributeValues).where(eq(componentAttributeValues.componentId, r.id));
    const attrObj: Record<string, string | boolean | null> = {};
    for (const a of attrs) {
      const code = defMap.get(a.attributeDefinitionId)?.code ?? String(a.attributeDefinitionId);
      attrObj[code] = a.valueText ?? (a.valueNumber != null ? String(a.valueNumber) : a.valueBoolean);
    }
    out.push({
      id: r.id,
      version: r.version,
      category: r.categoryId ? catMap.get(r.categoryId) : null,
      categoryId: r.categoryId,
      manufacturer: r.manufacturer,
      mpn: r.manufacturerPartNumber,
      name: r.name,
      description: r.description,
      datasheetUrl: r.datasheetUrl,
      supplierName: r.supplierName,
      notes: r.notes,
      attributes: attrObj,
    });
  }
  writeFileSync("catalog-dump.json", JSON.stringify({ count: out.length, components: out }, null, 2), "utf8");
  console.log("wrote", out.length, "components to catalog-dump.json");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});