import { applyMigrations } from "./migrate";
import { getDb } from "./client";

applyMigrations(await getDb())
  .then((ran) => {
    if (ran.length === 0) {
      console.log("Database schema is up to date.");
      return;
    }
    console.log(`Applied migrations: ${ran.join(", ")}`);
  })
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  });
