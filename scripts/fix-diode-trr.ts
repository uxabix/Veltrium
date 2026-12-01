import { readFileSync } from "fs";
import { createDatabase } from "../src/db/client";
import { attributeDefinitions, components } from "../src/db/schema";
import { eq } from "drizzle-orm";
import { getComponent, saveComponentAttributes } from "../src/server/catalog";

async function main() {
  const db = await createDatabase();
  const rows = JSON.parse(readFileSync("scripts/curated/diode-trr-patch.json", "utf8")) as {
    id: number;
    attributes: Record<string, string>;
  }[];
  const [def] = await db.select().from(attributeDefinitions).where(eq(attributeDefinitions.code, "diode_trr"));
  if (!def) throw new Error("no diode_trr");
  for (const row of rows) {
    const [comp] = await db.select().from(components).where(eq(components.id, row.id));
    if (!comp) continue;
    const full = await getComponent(db, row.id);
    if (!full) continue;
    await saveComponentAttributes(db, row.id, full.version, [
      { definitionId: def.id, value: row.attributes.diode_trr },
    ]);
    console.log("trr", row.id, row.attributes.diode_trr);
  }
}

main();