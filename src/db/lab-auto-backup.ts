import type { AppDatabase } from "@/db/client";

const DEBOUNCE_MS = 45_000;
const PERIODIC_MS = 3 * 60_000;
const MIN_GAP_MS = 90_000;

type BackupState = {
  started: boolean;
  dirty: boolean;
  debounce: ReturnType<typeof setTimeout> | null;
  flushing: boolean;
  lastWriteAt: number;
};

const globalBackup = globalThis as typeof globalThis & {
  partsLabAutoBackup?: BackupState;
};

function state(): BackupState {
  const holder = globalBackup.partsLabAutoBackup ?? {
    started: false,
    dirty: false,
    debounce: null,
    flushing: false,
    lastWriteAt: 0,
  };
  globalBackup.partsLabAutoBackup = holder;
  return holder;
}

async function flushBackup(db: AppDatabase): Promise<void> {
  const s = state();
  if (s.flushing) return;
  if (!s.dirty && Date.now() - s.lastWriteAt < PERIODIC_MS) return;
  const gap = Date.now() - s.lastWriteAt;
  if (gap < MIN_GAP_MS && s.lastWriteAt > 0) return;

  s.flushing = true;
  s.dirty = false;
  try {
    const { writeAutoBackup } = await import("@/db/lab-backup");
    const path = await writeAutoBackup(db, "auto-latest", { minComponents: 1 });
    if (path) s.lastWriteAt = Date.now();
  } catch {
    s.dirty = true;
  } finally {
    s.flushing = false;
  }
}

function scheduleDebounced(db: AppDatabase) {
  const s = state();
  if (s.debounce) clearTimeout(s.debounce);
  s.debounce = setTimeout(() => {
    s.debounce = null;
    void flushBackup(db);
  }, DEBOUNCE_MS);
}

/** Call after any catalog, stock, battery, project, package, or import write. */
export function notifyLabDataChanged(db: AppDatabase) {
  const s = state();
  s.dirty = true;
  scheduleDebounced(db);
}

/** Immediate backup (imports, explicit recovery). */
export async function backupLabNow(db: AppDatabase, label = "auto-latest"): Promise<string | null> {
  const s = state();
  const { writeAutoBackup } = await import("@/db/lab-backup");
  const path = await writeAutoBackup(db, label, { minComponents: 1 });
  if (path) {
    s.lastWriteAt = Date.now();
    s.dirty = false;
  }
  return path;
}

export function startAutomaticLabBackups(db: AppDatabase) {
  const s = state();
  if (s.started) return;
  s.started = true;
  setInterval(() => {
    s.dirty = true;
    void flushBackup(db);
  }, PERIODIC_MS);
}