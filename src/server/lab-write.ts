import type { AppDatabase } from "@/db/client";
import { notifyLabDataChanged } from "@/db/lab-guard";

/** Schedule an auto-backup after a successful database write. */
export function markLabWrite(db: AppDatabase) {
  notifyLabDataChanged(db);
}