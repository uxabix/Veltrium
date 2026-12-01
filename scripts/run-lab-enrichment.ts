import { createDatabase } from "../src/db/client";
import { applyMigrations } from "../src/db/migrate";
import { backupLabNow } from "../src/db/lab-guard";
import { runPostSnapshotEnrichment } from "../src/server/lab-enrichment";

async function main() {
  const db = await createDatabase();
  await applyMigrations(db);
  const notes = await runPostSnapshotEnrichment(db);
  for (const line of notes) console.log(line);
  const path = await backupLabNow(db);
  console.log(path ? `Wrote backup: ${path}` : "Backup skipped (lab smaller than threshold)");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});