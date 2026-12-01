"use client";

import { useFormState } from "react-dom";
import { useEffect, useRef, useState } from "react";
import { Download, X } from "lucide-react";
import { SubmitButton } from "@/components/submit-button";
import { buttonClass } from "@/components/styles";
import { Field, SelectInput, TextArea } from "@/components/ui";
import { importAction, type ImportState } from "@/app/settings/actions";

const initial: ImportState = { ok: true, message: "" };

export function ImportForm() {
  const [state, action] = useFormState(importAction, initial);
  const [payload, setPayload] = useState("");
  const [kind, setKind] = useState("snapshot");
  const [confirming, setConfirming] = useState(false);
  const [backupError, setBackupError] = useState("");
  const [savingCopy, setSavingCopy] = useState(false);
  const applyRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!confirming) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setConfirming(false);
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [confirming]);

  async function downloadThenReplace() {
    setBackupError("");
    setSavingCopy(true);
    try {
      const response = await fetch("/export/snapshot");
      if (!response.ok) {
        setBackupError("The current snapshot could not be downloaded. Nothing was replaced.");
        return;
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-");
      link.href = url;
      link.download = `veltrium-snapshot-${stamp}.json`;
      link.click();
      URL.revokeObjectURL(url);
      applyRef.current?.click();
    } catch {
      setBackupError("The current snapshot could not be downloaded. Nothing was replaced.");
    } finally {
      setSavingCopy(false);
    }
  }

  const snapshot = kind === "snapshot";

  return (
    <form id="import" action={action} className="grid gap-3 rounded-lg border border-line bg-panel p-4">
      <h2 className="text-sm font-semibold">Import</h2>
      <Field label="Type">
        <SelectInput name="kind" value={kind} onChange={(event) => setKind(event.target.value)}>
          <option value="snapshot">JSON snapshot</option>
          <option value="components">Component CSV</option>
          <option value="stock">Stock receipt CSV</option>
        </SelectInput>
      </Field>
      <Field label="File">
        <input
          type="file"
          accept=".json,.csv,text/csv,application/json"
          className="block w-full rounded-lg border border-dashed border-line px-3 py-6 text-sm"
          onChange={async (event) => {
            const file = event.target.files?.[0];
            if (!file) return;
            setPayload(await file.text());
          }}
        />
      </Field>
      <details className="group">
        <summary className="cursor-pointer text-sm text-muted">Edit source</summary>
        <TextArea name="payload" value={payload} onChange={(event) => setPayload(event.target.value)} rows={8} className="mt-2 font-mono" />
      </details>
      <div className="flex flex-wrap gap-2">
        <button type="submit" name="intent" value="preview" className={buttonClass.quiet}>
          Review
        </button>
        <button type="button" className={buttonClass.primary} onClick={() => setConfirming(true)}>
          {snapshot ? "Replace lab" : "Apply import"}
        </button>
      </div>
      {confirming ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div role="dialog" aria-label={snapshot ? "Replace the lab" : "Apply this import"} className="grid w-full max-w-3xl gap-3 rounded-lg border border-line bg-panel p-5">
            <div className="flex items-start justify-between gap-3">
              <h2 className="text-lg font-semibold">{snapshot ? "This replaces the whole lab" : "Apply this import"}</h2>
              <button type="button" aria-label="Close" className={buttonClass.ghost} onClick={() => setConfirming(false)}>
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-sm text-muted">
              {snapshot
                ? "Every current record is deleted and replaced by this file, including parts, stock, packages, image links, tests, and projects. Save a snapshot of the current lab first unless you already have a copy you trust."
                : "CSV import adds or updates the rows in this file. The rest of the lab stays as it is."}
            </p>
            <input type="hidden" name="confirm" value="yes" />
            {backupError ? <p className="text-sm text-danger">{backupError}</p> : null}
            <div className="flex flex-nowrap items-center justify-end gap-2">
              <button type="button" className={`${buttonClass.quiet} whitespace-nowrap`} onClick={() => setConfirming(false)}>
                Cancel
              </button>
              {snapshot ? (
                <>
                  <button type="button" className={`${buttonClass.danger} whitespace-nowrap`} disabled={savingCopy} onClick={() => applyRef.current?.click()}>
                    Replace without a backup
                  </button>
                  <button type="button" className={`${buttonClass.primary} whitespace-nowrap`} disabled={savingCopy} onClick={() => void downloadThenReplace()}>
                    <Download className="h-4 w-4" />
                    {savingCopy ? "Saving current snapshot…" : "Save current snapshot, then replace"}
                  </button>
                  <button ref={applyRef} type="submit" name="intent" value="apply" className="hidden">
                    Replace
                  </button>
                </>
              ) : (
                <SubmitButton name="intent" value="apply">
                  Apply import
                </SubmitButton>
              )}
            </div>
          </div>
        </div>
      ) : null}
      {state.ok && state.message ? <p className="text-sm text-ok">{state.message}</p> : null}
      {!state.ok ? <p className="text-sm text-danger">{state.error}</p> : null}
      <p className="text-xs text-muted">
        Review runs the import inside a transaction that is rolled back. A JSON snapshot replaces the lab. Component CSV headers: category, manufacturer, manufacturer_part_number, name, description, datasheet_url, lifecycle. Stock CSV headers: manufacturer_part_number, location, quantity.
      </p>
    </form>
  );
}
