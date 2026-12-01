import { mkdirSync, readFileSync, writeFileSync, existsSync, readdirSync, unlinkSync } from "fs";
import path from "path";
import { sql } from "drizzle-orm";
import type { AppDatabase } from "@/db/client";
import { dataDirectory } from "@/db/client";
import { buildSnapshot, importSnapshot, parseSnapshot, snapshotToJson } from "@/server/snapshot";

const DEMO_MPN = new Set(["RC0805FR-0710KL", "CL21A106KOQNNNE", "ATMEGA328P-AU"]);
const MIN_REAL_LAB = 20;
const STAMPED_BACKUP_KEEP = 15;

export function backupDirectory(): string {
  return path.join(path.dirname(dataDirectory()), "backups");
}

async function componentCount(db: AppDatabase): Promise<number> {
  const result = await db.execute(sql`select count(*)::int as count from components`);
  const rows = Array.isArray(result) ? result : result.rows;
  return Number(rows[0]?.count ?? 0);
}

function looksLikeDemoSeed(count: number, sampleMpn: string[]): boolean {
  if (count > MIN_REAL_LAB) return false;
  if (count <= 5 && sampleMpn.every((m) => DEMO_MPN.has(m) || m.startsWith("EXAMPLE"))) return true;
  return count <= 8;
}

export async function writeAutoBackup(
  db: AppDatabase,
  label = "auto-latest",
  options?: { minComponents?: number },
): Promise<string | null> {
  const count = await componentCount(db);
  const minCount = options?.minComponents ?? (label === "pre-import" ? 1 : MIN_REAL_LAB);
  if (count < minCount) return null;
  const dir = backupDirectory();
  mkdirSync(dir, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const body = snapshotToJson(await buildSnapshot(db));
  const latest = path.join(dir, `${label}.json`);
  const stamped = path.join(dir, `veltrium-${stamp}.json`);
  writeFileSync(latest, body, "utf8");
  writeFileSync(stamped, body, "utf8");
  const files = readdirSync(dir)
    .filter((f) => f.startsWith("veltrium-") && f.endsWith(".json"))
    .sort()
    .reverse();
  for (const old of files.slice(STAMPED_BACKUP_KEEP)) {
    try {
      unlinkSync(path.join(dir, old));
    } catch {
    }
  }
  return latest;
}

export function hasAnyLabBackup(): boolean {
  const dir = backupDirectory();
  if (!existsSync(dir)) return false;
  return readdirSync(dir).some((f) => f.endsWith(".json"));
}

export async function tryRestoreFromLatestBackup(db: AppDatabase): Promise<boolean> {
  const latest = path.join(backupDirectory(), "auto-latest.json");
  if (!existsSync(latest)) return false;
  const text = readFileSync(latest, "utf8");
  const snapshot = parseSnapshot(text);
  await importSnapshot(db, snapshot);
  const { runPostSnapshotEnrichment } = await import("@/server/lab-enrichment");
  await runPostSnapshotEnrichment(db);
  return true;
}

export async function guardAgainstSilentDataLoss(db: AppDatabase): Promise<void> {
  const count = await componentCount(db);
  if (count >= MIN_REAL_LAB) return;

  if (!hasAnyLabBackup()) {
    if (count === 0) return;
    const sample = await db.execute(sql`
      select manufacturer_part_number as mpn from components order by id limit 8
    `);
    const rows = Array.isArray(sample) ? sample : sample.rows;
    const mpns = rows.map((r: { mpn: string | null }) => String(r.mpn ?? ""));
    if (looksLikeDemoSeed(count, mpns)) {
      throw new Error(
        "Laboratory data was replaced with the built-in demo parts. " +
          "Import your snapshot in Settings (use Download first to keep a copy), " +
          "or place auto-latest.json under .data/backups/.",
      );
    }
    return;
  }

  if (count === 0) {
    const restored = await tryRestoreFromLatestBackup(db);
    if (restored) return;
    throw new Error(
      "Laboratory data is missing but a backup exists in .data/backups/. " +
        "Restore failed — import auto-latest.json from Settings instead.",
    );
  }

  const sample = await db.execute(sql`
    select manufacturer_part_number as mpn from components order by id limit 8
  `);
  const rows = Array.isArray(sample) ? sample : sample.rows;
  const mpns = rows.map((r: { mpn: string | null }) => String(r.mpn ?? ""));
  if (looksLikeDemoSeed(count, mpns)) {
    const restored = await tryRestoreFromLatestBackup(db);
    if (restored) return;
    throw new Error(
      "Laboratory data looks like the demo seed while backups are available. " +
        "Automatic restore did not run — import .data/backups/auto-latest.json in Settings.",
    );
  }
}