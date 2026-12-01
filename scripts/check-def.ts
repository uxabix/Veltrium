import { createDatabase } from "../src/db/client";
import { attributeDefinitions } from "../src/db/schema";
import { eq } from "drizzle-orm";

async function main() {
  const db = await createDatabase();
  const rows = await db.select().from(attributeDefinitions).where(eq(attributeDefinitions.code, "diode_trr"));
  console.log(rows);
}
main();