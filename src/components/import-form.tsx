"use client";

import { useFormState } from "react-dom";
import { useState } from "react";
import { SubmitButton } from "@/components/submit-button";
import { Field, SelectInput, TextArea } from "@/components/ui";
import { importAction, type ImportState } from "@/app/settings/actions";

const initial: ImportState = { ok: true, message: "" };

export function ImportForm() {
  const [state, action] = useFormState(importAction, initial);
  const [payload, setPayload] = useState("");

  return (
    <form action={action} className="grid gap-3 border border-line bg-panel p-4">
      <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">Import</h2>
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
          className="text-sm"
          onChange={async (event) => {
            const file = event.target.files?.[0];
            if (!file) return;
            setPayload(await file.text());
          }}
        />
      </Field>
      <Field label="Contents">
        <TextArea name="payload" value={payload} onChange={(event) => setPayload(event.target.value)} rows={8} className="font-mono" required />
      </Field>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="confirm" value="yes" />
        I reviewed this import and want to apply it
      </label>
      <div className="flex flex-wrap gap-2">
        <button type="submit" name="intent" value="preview" className="rounded border border-line bg-white px-3 py-1.5 text-sm">
          Review
        </button>
        <SubmitButton name="intent" value="apply">Apply import</SubmitButton>
      </div>
      {state.ok && state.message ? <p className="text-sm text-ok">{state.message}</p> : null}
      {!state.ok ? <p className="text-sm text-danger">{state.error}</p> : null}
      <p className="text-xs text-muted">
        Review checks the file inside a transaction that is rolled back. Apply writes it. Component CSV headers: category, manufacturer, manufacturer_part_number, name, description, datasheet_url, lifecycle. Stock CSV headers: manufacturer_part_number, location, quantity.
      </p>
    </form>
  );
}
