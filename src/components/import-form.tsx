"use client";

import { useFormState } from "react-dom";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Download, Loader2, X } from "lucide-react";
import { SubmitButton } from "@/components/submit-button";
import { buttonClass } from "@/components/styles";
import { Field, SelectInput, TextArea } from "@/components/ui";
import { importAction, type ImportState } from "@/app/settings/actions";
import { ImportConfirmDialog } from "@/components/import-confirm-dialog";

const initial: ImportState = { ok: true, message: "" };

function isApplyResult(state: ImportState): boolean {
  if (!state.ok) return true;
  if (!state.message.trim()) return false;
  return !state.message.startsWith("Preview only");
}

export function ImportForm() {
  const router = useRouter();
  const [state, action] = useFormState(importAction, initial);
  const [payload, setPayload] = useState("");
  const [kind, setKind] = useState("snapshot");
  const [confirming, setConfirming] = useState(false);
  const [backupError, setBackupError] = useState("");
  const [savingCopy, setSavingCopy] = useState(false);
  const applyRef = useRef<HTMLButtonElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const awaitingApply = useRef(false);

  const [lastApply, setLastApply] = useState<ImportState | null>(null);

  useEffect(() => {
    if (!awaitingApply.current) return;
    if (!isApplyResult(state)) return;
    awaitingApply.current = false;
    setLastApply(state);
  }, [state]);

  function dismissImportResult() {
    setConfirming(false);
    if (lastApply?.ok) router.refresh();
  }

  useEffect(() => {
    if (!confirming) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setConfirming(false);
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [confirming]);

  function markApply() {
    awaitingApply.current = true;
  }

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
      markApply();
      const apply = applyRef.current;
      const form = formRef.current;
      if (apply && form) form.requestSubmit(apply);
      else applyRef.current?.click();
    } catch {
      setBackupError("The current snapshot could not be downloaded. Nothing was replaced.");
    } finally {
      setSavingCopy(false);
    }
  }

  const snapshot = kind === "snapshot";
  const feedback = lastApply ?? (isApplyResult(state) ? state : null);
  const applied = feedback !== null;
  const statusInDialog = confirming && feedback && !feedback.ok ? feedback.error : null;
  const successInDialog = confirming && feedback?.ok ? feedback.message : null;

  return (
    <form
      ref={formRef}
      id="import"
      action={action}
      className="grid gap-3 rounded-lg border border-line bg-panel p-4"
      onSubmit={(event) => {
        const intent = new FormData(event.currentTarget).get("intent");
        if (intent === "apply") markApply();
      }}
    >
      <h2 className="text-sm font-semibold">Import</h2>
      {applied && feedback?.ok ? (
        <p className="rounded-md border border-ok/40 bg-ok/10 px-3 py-2 text-sm text-ok">{feedback.message}</p>
      ) : null}
      {applied && feedback && !feedback.ok ? (
        <p className="rounded-md border border-danger/40 bg-danger/10 px-3 py-2 text-sm text-danger">{feedback.error}</p>
      ) : null}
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
        <button
          type="button"
          className={buttonClass.primary}
          disabled={!payload.trim()}
          onClick={() => {
            if (!confirming) setLastApply(null);
            setConfirming(true);
          }}
        >
          {snapshot ? "Replace lab" : "Apply import"}
        </button>
      </div>
      {confirming ? (
        <ImportConfirmDialog
          snapshot={snapshot}
          backupError={backupError}
          savingCopy={savingCopy}
          payloadEmpty={!payload.trim()}
          statusError={statusInDialog}
          onCancel={() => {
            if (awaitingApply.current) return;
            if (lastApply) dismissImportResult();
            else setConfirming(false);
          }}
          applyRef={applyRef}
          onDownloadThenReplace={() => void downloadThenReplace()}
          statusSuccess={successInDialog}
          onDismissResult={lastApply ? dismissImportResult : undefined}
        />
      ) : null}
      {state.ok && state.message && !applied && !confirming ? <p className="text-sm text-ok">{state.message}</p> : null}
      {!state.ok && !applied && !confirming ? <p className="text-sm text-danger">{state.error}</p> : null}
      <p className="text-xs text-muted">
        Review runs the import inside a transaction that is rolled back. A JSON snapshot replaces the lab. Component CSV headers: category, manufacturer, manufacturer_part_number, name, description, datasheet_url, lifecycle. Stock CSV headers: manufacturer_part_number, location, quantity.
      </p>
    </form>
  );
}