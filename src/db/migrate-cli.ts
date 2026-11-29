import { applyMigrations } from "./migrate";
import { getDb } from "./client";

async function main() {
  const ran = await applyMigrations(await getDb());
  if (ran.length === 0) {
    console.log("Database schema is up to date.");
    return;
  }
  console.log(`Applied migrations: ${ran.join(", ")}`);
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
