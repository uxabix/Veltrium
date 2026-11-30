"use server";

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
      const report = await importRecords(db, kind, text);
      return { ok: true, message: describeReport(report) };
    }
    const report = await previewRecords(db, kind, text);
    return {
      ok: true,
      message: `Preview only, nothing was written. ${describeReport(report)} Stock lines in a snapshot are extra receipts and increase on-hand quantity. Existing battery tests with the same cell, time, and kind are kept.`,
    };
  } catch (error) {
    return { ok: false, error: failureMessage(error) };
  }
}
