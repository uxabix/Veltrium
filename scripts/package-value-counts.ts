import { createDatabase } from "../src/db/client";
import { applyMigrations } from "../src/db/migrate";
import { attributeDefinitions, componentAttributeValues } from "../src/db/schema";
import { eq } from "drizzle-orm";

async function main() {
  const db = await createDatabase();
  await applyMigrations(db);
  const [pkgDef] = await db.select().from(attributeDefinitions).where(eq(attributeDefinitions.code, "package"));
  if (!pkgDef) throw new Error("no package def");
  const vals = await db
    .select({ v: componentAttributeValues.valueText })
    .from(componentAttributeValues)
    .where(eq(componentAttributeValues.attributeDefinitionId, pkgDef.id));
  const counts = new Map<string, number>();
  for (const { v } of vals) {
    const k = (v || "").trim();
    counts.set(k, (counts.get(k) || 0) + 1);
  }
  const focus = [...counts.entries()].filter(([k]) => /dip|through|module|development|to-220/i.test(k));
  console.log({ focus, dip8: counts.get("DIP-8"), pdip8: counts.get("PDIP-8"), through: counts.get("through-hole") });
}

main().catch(console.error);