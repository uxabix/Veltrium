import { eq } from "drizzle-orm";
import { createDatabase } from "../src/db/client";
import { components } from "../src/db/schema";
import { updateComponent } from "../src/server/catalog";

const TEXT =
  "Classic bipolar timer IC for monostable pulses, astable oscillators, simple PWM, and delay circuits. Prefer CMOS variants (e.g. TLC555) in battery projects; this part is cheap, forgiving, and fine from 5 V rails, but draws more idle current and produces larger supply glitches than modern timers.";

async function main() {
  const db = await createDatabase();
  const [row] = await db.select().from(components).where(eq(components.manufacturerPartNumber, "NE555P"));
  if (!row) return;
  await updateComponent(db, row.id, {
    categoryId: row.categoryId != null ? String(row.categoryId) : "",
    manufacturer: row.manufacturer,
    manufacturerPartNumber: row.manufacturerPartNumber,
    name: row.name,
    description: TEXT,
    datasheetUrl: row.datasheetUrl ?? "",
    imageUrl: row.imageUrl ?? "",
    notes: row.notes,
    supplierName: row.supplierName,
    supplierUrl: row.supplierUrl ?? "",
    supplierPartNumber: row.supplierPartNumber,
    lifecycle: row.lifecycle as "active" | "archived",
    version: row.version,
  });
  console.log("updated NE555P description");
}

main();