"use client";

import { useFormState } from "react-dom";
import { useState } from "react";
import { SubmitButton } from "@/components/submit-button";
import { buttonClass } from "@/components/styles";
import { Field, SelectInput, TextArea } from "@/components/ui";
import { importAction, type ImportState } from "@/app/settings/actions";

const initial: ImportState = { ok: true, message: "" };

export function ImportForm() {
  const [state, action] = useFormState(importAction, initial);
  const [payload, setPayload] = useState("");
  const [confirming, setConfirming] = useState(false);

  return (
    <form action={action} className="grid gap-3 rounded-lg border border-line bg-panel p-4">
      <h2 className="text-sm font-semibold">Import</h2>
      <Field label="Type">
        <SelectInput name="kind" defaultValue="snapshot">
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
        <button type="button" className={buttonClass.primary} onClick={() => setConfirming(true)}>Apply import</button>
      </div>
      {confirming ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="grid w-full max-w-md gap-3 rounded-lg border border-line bg-panel p-5">
            <h2 className="text-lg font-semibold">Apply this import</h2>
            <p className="text-sm text-muted">Review checks nothing is written. Apply adds the rows in this file. Snapshot stock lines become extra receipts.</p>
            <input type="hidden" name="confirm" value="yes" />
            <div className="flex justify-end gap-2">
              <button type="button" className={buttonClass.quiet} onClick={() => setConfirming(false)}>Cancel</button>
              <SubmitButton name="intent" value="apply">Apply import</SubmitButton>
            </div>
          </div>
        </div>
      ) : null}
      {state.ok && state.message ? <p className="text-sm text-ok">{state.message}</p> : null}
      {!state.ok ? <p className="text-sm text-danger">{state.error}</p> : null}
      <p className="text-xs text-muted">
        Review checks the file inside a transaction that is rolled back. Apply writes it. Component CSV headers: category, manufacturer, manufacturer_part_number, name, description, datasheet_url, lifecycle. Stock CSV headers: manufacturer_part_number, location, quantity.
      </p>
    </form>
  );
}
