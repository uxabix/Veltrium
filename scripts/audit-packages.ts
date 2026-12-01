import { createDatabase } from "../src/db/client";
import { applyMigrations } from "../src/db/migrate";
import { attributeDefinitions, componentAttributeValues, components, packageProfiles } from "../src/db/schema";
import { and, eq } from "drizzle-orm";

async function main() {
  const db = await createDatabase();
  await applyMigrations(db);
  const [pkgDef] = await db.select().from(attributeDefinitions).where(eq(attributeDefinitions.code, "package"));
  if (!pkgDef) throw new Error("no package def");
  const profiles = await db.select().from(packageProfiles).where(eq(packageProfiles.kind, "component"));
  const profSet = new Set(profiles.map((p) => p.name.trim().toLowerCase()));

  const rows = await db.select({ id: components.id, mpn: components.manufacturerPartNumber }).from(components);
  let missing = 0;
  let noProfile: { mpn: string; pkg: string }[] = [];

  for (const row of rows) {
    const [attr] = await db
      .select()
      .from(componentAttributeValues)
      .where(and(eq(componentAttributeValues.componentId, row.id), eq(componentAttributeValues.attributeDefinitionId, pkgDef.id)));
    const pkg = attr?.valueText?.trim();
    if (!pkg) {
      missing++;
      continue;
    }
    if (!profSet.has(pkg.toLowerCase())) noProfile.push({ mpn: row.mpn, pkg });
  }

  console.log({
    components: rows.length,
    missingPackage: missing,
    packageWithoutProfile: noProfile.length,
    profileCount: profiles.length,
  });
  if (missing > 0) {
    const empty: string[] = [];
    for (const row of rows) {
      const [attr] = await db
        .select()
        .from(componentAttributeValues)
        .where(and(eq(componentAttributeValues.componentId, row.id), eq(componentAttributeValues.attributeDefinitionId, pkgDef.id)));
      if (!attr?.valueText?.trim()) empty.push(row.mpn);
    }
    console.log("missing MPNs", empty);
  }
  console.log("no profile sample", noProfile.slice(0, 20));

  const check = ["10A10", "13003 43", "13003b", "1N4148 [through-hole]", "1N4148 [LL-34]"];
  for (const mpn of check) {
    const [c] = await db.select().from(components).where(eq(components.manufacturerPartNumber, mpn));
    if (!c) {
      console.log(mpn, "not in db");
      continue;
    }
    const [attr] = await db
      .select()
      .from(componentAttributeValues)
      .where(and(eq(componentAttributeValues.componentId, c.id), eq(componentAttributeValues.attributeDefinitionId, pkgDef.id)));
    const pkg = attr?.valueText ?? "";
    const ok = profSet.has(pkg.toLowerCase());
    console.log(mpn, "→", pkg, ok ? "linked" : "NO PROFILE");
  }
}

main().catch(console.error);