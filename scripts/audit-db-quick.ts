import { createDatabase } from "../src/db/client";
import { applyMigrations } from "../src/db/migrate";
import { batteries, batteryTests, components } from "../src/db/schema";

async function main() {
  const db = await createDatabase();
  await applyMigrations(db);
  const cells = await db.select().from(batteries);
  const tests = await db.select().from(batteryTests);
  const comps = await db.select({ id: components.id, description: components.description }).from(components);
  const bilingual = comps.filter((c) => /[\u0400-\u04FF]/.test(c.description) && /^[A-Za-z]/.test(c.description.trim()));
  console.log({ cells: cells.length, tests: tests.length, components: comps.length, bilingual: bilingual.length });
}

main();