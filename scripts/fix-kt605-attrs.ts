import { and, eq } from "drizzle-orm";
import { createDatabase } from "../src/db/client";
import { attributeDefinitions, componentAttributeValues, components } from "../src/db/schema";
import { getComponent, saveComponentAttributes } from "../src/server/catalog";

async function main() {
  const db = await createDatabase();
  const [row] = await db.select().from(components).where(eq(components.manufacturerPartNumber, "KT605BM (КТ605БМ, date code 86)"));
  if (!row) return;
  const pnpCodes = ["pnp_vceo", "pnp_ic", "pnp_hfe_min", "pnp_hfe_max", "pnp_pd"];
  const defs = await db.select().from(attributeDefinitions);
  const defByCode = new Map(defs.map((d) => [d.code, d.id]));
  for (const code of pnpCodes) {
    const id = defByCode.get(code);
    if (id)
      await db
        .delete(componentAttributeValues)
        .where(
          and(eq(componentAttributeValues.componentId, row.id), eq(componentAttributeValues.attributeDefinitionId, id)),
        );
  }
  const full = await getComponent(db, row.id);
  if (!full) return;
  const entries = [
    { code: "npn_vceo", value: "400" },
    { code: "npn_ic", value: "3" },
    { code: "npn_hfe_min", value: "20" },
    { code: "npn_hfe_max", value: "80" },
    { code: "npn_pd", value: "25" },
  ]
    .map((e) => {
      const definitionId = defByCode.get(e.code);
      return definitionId ? { definitionId, value: e.value } : null;
    })
    .filter((e): e is { definitionId: number; value: string } => e !== null);
  await saveComponentAttributes(db, row.id, full.version, entries);
  console.log("KT605 attrs fixed");
}

main();