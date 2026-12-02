import { readFileSync, writeFileSync, existsSync } from "fs";
import path from "path";
import { sql } from "drizzle-orm";
import type { AppDatabase } from "@/db/client";
import { buildSnapshot, importSnapshot, parseSnapshot, snapshotToJson } from "@/server/snapshot";

const DEMO_MPN = new Set(["RC0805FR-0710KL", "CL21A106KOQNNNE", "ATMEGA328P-AU"]);
const MIN_REAL_LAB = 20;

/** Fixed filenames in the repo — deploy environments must not create new files. */
export const BACKUP_SLOT_IDS = ["slot-1", "slot-2", "slot-3"] as const;
export type BackupSlotId = (typeof BACKUP_SLOT_IDS)[number];

export function backupDirectory(): string {
  return path.join(process.cwd(), "lab-backups");
}

export function backupSlotPath(slotId: BackupSlotId): string {
  return path.join(backupDirectory(), `${slotId}.json`);
}

const globalRotate = globalThis as typeof globalThis & { partsLabBackupRotate?: number };

function nextRotateIndex(): number {
  const current = globalRotate.partsLabBackupRotate ?? 0;
  const next = (current + 1) % BACKUP_SLOT_IDS.length;
  globalRotate.partsLabBackupRotate = next;
  return current;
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

export type BackupSlotInfo = {
  id: BackupSlotId;
  title: string;
  exportedAt: string | null;
  componentCount: number;
  populated: boolean;
  sizeBytes: number;
};

function snapshotMeta(text: string): { exportedAt: string | null; componentCount: number; populated: boolean } {
  try {
    const raw = JSON.parse(text) as { exportedAt?: string; components?: unknown[] };
    const componentCount = Array.isArray(raw.components) ? raw.components.length : 0;
    const exportedAt = typeof raw.exportedAt === "string" && raw.exportedAt.length ? raw.exportedAt : null;
    const populated = componentCount > 0;
    return { exportedAt, componentCount, populated };
  } catch {
    return { exportedAt: null, componentCount: 0, populated: false };
  }
}

export function listBackupSlots(): BackupSlotInfo[] {
  return BACKUP_SLOT_IDS.map((id, index) => {
    const file = backupSlotPath(id);
    if (!existsSync(file)) {
      return {
        id,
        title: `Backup ${index + 1}`,
        exportedAt: null,
        componentCount: 0,
        populated: false,
        sizeBytes: 0,
      };
    }
    const text = readFileSync(file, "utf8");
    const meta = snapshotMeta(text);
    return {
      id,
      title: `Backup ${index + 1}`,
      exportedAt: meta.exportedAt,
      componentCount: meta.componentCount,
      populated: meta.populated,
      sizeBytes: Buffer.byteLength(text, "utf8"),
    };
  });
}

export function readBackupSlotText(slotId: BackupSlotId): string {
  const file = backupSlotPath(slotId);
  if (!existsSync(file)) throw new Error(`Backup file ${slotId}.json is missing from lab-backups/.`);
  return readFileSync(file, "utf8");
}

/** Overwrite the next slot file in rotation (no new files, no mkdir). */
export async function writeAutoBackup(
  db: AppDatabase,
  _label = "auto-latest",
  options?: { minComponents?: number; slotId?: BackupSlotId },
): Promise<string | null> {
  const count = await componentCount(db);
  const minCount = options?.minComponents ?? 1;
  if (count < minCount) return null;

  const slotId = options?.slotId ?? BACKUP_SLOT_IDS[nextRotateIndex()]!;
  const target = backupSlotPath(slotId);
  if (!existsSync(target)) {
    throw new Error(`Cannot save backup: ${target} is missing. Add lab-backups/${slotId}.json to the deployment.`);
  }
  const body = snapshotToJson(await buildSnapshot(db));
  writeFileSync(target, body, "utf8");
  return target;
}

export function hasAnyLabBackup(): boolean {
  return listBackupSlots().some((slot) => slot.populated);
}

/** Manual restore only — used from Settings, not on startup. */
export async function restoreBackupSlot(db: AppDatabase, slotId: BackupSlotId): Promise<void> {
  const text = readBackupSlotText(slotId);
  const meta = snapshotMeta(text);
  if (!meta.populated) {
    throw new Error("This backup slot is still empty. Choose another slot or export a snapshot first.");
  }
  const snapshot = parseSnapshot(text);
  await importSnapshot(db, snapshot);
  const { runPostSnapshotEnrichment } = await import("@/server/lab-enrichment");
  await runPostSnapshotEnrichment(db);
}

/** No automatic restore — only block silent demo re-seed when a populated slot exists. */
export async function guardAgainstSilentDataLoss(db: AppDatabase): Promise<void> {
  const count = await componentCount(db);
  if (count >= MIN_REAL_LAB) return;

  const sample = await db.execute(sql`
    select manufacturer_part_number as mpn from components order by id limit 8
  `);
  const rows = Array.isArray(sample) ? sample : sample.rows;
  const mpns = rows.map((r: { mpn: string | null }) => String(r.mpn ?? ""));

  if (count === 0) return;

  if (looksLikeDemoSeed(count, mpns) && hasAnyLabBackup()) {
    throw new Error(
      "Laboratory data looks like the built-in demo seed while backup slots contain a real lab. " +
        "Open Settings → Automatic backups and restore a slot manually.",
    );
  }
}