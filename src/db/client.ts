import { mkdirSync } from "fs";
import path from "path";
import { PGlite } from "@electric-sql/pglite";
import { drizzle as drizzlePglite, type PgliteDatabase } from "drizzle-orm/pglite";
import * as schema from "./schema";

export type AppDatabase = PgliteDatabase<typeof schema>;

type GlobalDb = {
  database?: AppDatabase;
  pglite?: PGlite;
};

const globalDb = globalThis as typeof globalThis & { partsStorage?: GlobalDb };

function connectionString(): string | undefined {
  const value = process.env.DATABASE_URL?.trim();
  return value ? value : undefined;
}

export function dataDirectory(): string {
  return process.env.PGLITE_DATA_DIR?.trim() || path.join(process.cwd(), ".data", "pglite");
}

export async function createDatabase(): Promise<AppDatabase> {
  const url = connectionString();
  if (url) {
    const { default: pg } = await import("pg");
    const { drizzle: drizzlePg } = await import("drizzle-orm/node-postgres");
    const pool = new pg.Pool({ connectionString: url, max: 10 });
    return drizzlePg(pool, { schema }) as unknown as AppDatabase;
  }

  const directory = dataDirectory();
  mkdirSync(directory, { recursive: true });
  const client = new PGlite(directory);
  await client.waitReady;
  const holder = globalDb.partsStorage ?? {};
  holder.pglite = client;
  globalDb.partsStorage = holder;
  return drizzlePglite(client, { schema });
}

let opening: Promise<AppDatabase> | null = null;

export async function getDb(): Promise<AppDatabase> {
  const { assertLabAccess } = await import("@/server/access");
  await assertLabAccess();
  if (globalDb.partsStorage?.database) {
    const { startAutomaticLabBackups } = await import("./lab-guard");
    startAutomaticLabBackups(globalDb.partsStorage.database);
    return globalDb.partsStorage.database;
  }
  if (!opening) {
    opening = (async () => {
      const database = await createDatabase();
      const { applyMigrations } = await import("./migrate");
      const { seedIfEmpty } = await import("./seed");
      await applyMigrations(database);
      const { guardAgainstSilentDataLoss } = await import("./lab-guard");
      await guardAgainstSilentDataLoss(database);
      await seedIfEmpty(database);
      const { ensureExampleBatteries } = await import("./seed");
      await ensureExampleBatteries(database);
      const { backupLabNow, startAutomaticLabBackups } = await import("./lab-guard");
      await backupLabNow(database).catch(() => undefined);
      startAutomaticLabBackups(database);
      globalDb.partsStorage = { ...globalDb.partsStorage, database };
      return database;
    })().catch((error) => {
      opening = null;
      throw error;
    });
  }
  return opening;
}

export async function createEphemeralDatabase(): Promise<AppDatabase> {
  const client = new PGlite();
  await client.waitReady;
  return drizzlePglite(client, { schema });
}
