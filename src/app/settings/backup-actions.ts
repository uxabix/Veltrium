"use server";

import { revalidatePath } from "next/cache";
import { getDb } from "@/db/client";
import { assertLabAccess } from "@/server/access";
import { failureMessage } from "@/server/action";
import { BACKUP_SLOT_IDS, type BackupSlotId, backupLabNow, restoreBackupSlot } from "@/db/lab-guard";

export type RestoreBackupState = { ok: boolean; message: string };

export async function restoreBackupAction(_previous: RestoreBackupState, formData: FormData): Promise<RestoreBackupState> {
  await assertLabAccess();
  if (formData.get("confirm") !== "yes") {
    return { ok: false, message: "Confirm before replacing the lab." };
  }
  const slot = String(formData.get("slot") || "");
  if (!BACKUP_SLOT_IDS.includes(slot as BackupSlotId)) {
    return { ok: false, message: "Unknown backup slot." };
  }
  try {
    const db = await getDb();
    await backupLabNow(db);
    await restoreBackupSlot(db, slot as BackupSlotId);
    revalidatePath("/", "layout");
    return { ok: true, message: `Laboratory replaced from ${slot}.json. Curated package sync ran after import.` };
  } catch (error) {
    return { ok: false, message: failureMessage(error) };
  }
}