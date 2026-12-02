import type { AppDatabase } from "@/db/client";
import { notifyLabDataChanged } from "@/db/lab-auto-backup";

/** Schedule an auto-backup after a successful database write. */
export function markLabWrite(db: AppDatabase) {
  notifyLabDataChanged(db);
}