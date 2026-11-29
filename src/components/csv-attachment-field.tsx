"use client";

import { useState } from "react";
import { Field, TextArea } from "@/components/ui";

export function CsvAttachmentField() {
  const [text, setText] = useState("");
  const [fileName, setFileName] = useState("");

  return (
    <div className="md:col-span-2">
      <Field label="CSV attachment">
        <input
          type="file"
          accept=".csv,text/csv,text/plain"
          className="mb-2 block text-sm"
          onChange={async (event) => {
            const file = event.target.files?.[0];
            if (!file) return;
            const contents = await file.text();
            setText(contents.slice(0, 100_000));
            setFileName(file.name);
          }}
        />
        <TextArea
          name="attachmentCsv"
          rows={3}
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder="time_s,voltage_v,current_a"
          className="font-mono"
        />
      </Field>
      {fileName ? <p className="mt-1 text-xs text-muted">Loaded {fileName}. The text is stored with the test record.</p> : null}
    </div>
  );
}