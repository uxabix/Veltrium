"use server";

import { revalidatePath } from "next/cache";
import { getDb } from "@/db/client";
import { assertLabAccess } from "@/server/access";
import { failureMessage } from "@/server/action";
import { describeReport, importRecords, previewRecords } from "@/server/transfer";

export type ImportState = { ok: true; message: string } | { ok: false; error: string };

export async function importAction(_previous: ImportState, formData: FormData): Promise<ImportState> {
  await assertLabAccess();
  const kindValue = String(formData.get("kind") || "snapshot");
  const text = String(formData.get("payload") || "");
  const intent = String(formData.get("intent") || "preview");
  if (kindValue !== "snapshot" && kindValue !== "components" && kindValue !== "stock") {
    return { ok: false, error: "Choose a supported import type." };
  }
  const kind = kindValue;
  try {
    const db = await getDb();
    if (intent === "apply") {
      if (formData.get("confirm") !== "yes") {
        return { ok: false, error: "Confirm that you have reviewed this import before applying it." };
      }
      const { backupLabNow } = await import("@/db/lab-guard");
      if (kind === "snapshot") {
        await backupLabNow(db, "pre-import");
      }
      const report = await importRecords(db, kind, text);
      let extra = "";
      if (kind === "snapshot") {
        const { runPostSnapshotEnrichment } = await import("@/server/lab-enrichment");
        const notes = await runPostSnapshotEnrichment(db);
        await backupLabNow(db);
        extra = notes.length ? ` ${notes.join(" ")}` : "";
      }
      revalidatePath("/", "layout");
      return { ok: true, message: `${describeReport(report)}${extra}` };
    }
    const report = await previewRecords(db, kind, text);
    const scope = kind === "snapshot" ? "Applying a snapshot replaces the whole lab. Records that are not in the file are deleted." : "CSV import adds or updates matching rows and leaves the rest of the lab in place.";
    return { ok: true, message: `Preview only, nothing was written. ${describeReport(report)} ${scope}` };
  } catch (error) {
    return { ok: false, error: failureMessage(error) };
  }
}
