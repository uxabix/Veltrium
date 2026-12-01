/**
 * Fill missing/wrong component `package` attributes from the reference CSV and MPN brackets,
 * then ensure matching rows in package_profiles.
 */
import { createDatabase } from "../src/db/client";
import { applyMigrations } from "../src/db/migrate";
import { syncPackagesFromReference } from "../src/server/package-sync";

async function main() {
  const csvPath = process.argv[2];
  const db = await createDatabase();
  await applyMigrations(db);
  const result = await syncPackagesFromReference(db, csvPath);
  console.log(result);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});