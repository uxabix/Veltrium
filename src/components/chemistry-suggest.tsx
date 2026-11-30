"use client";

import { useMemo, useState } from "react";
import { Field, TextArea, TextInput } from "@/components/ui";

export type ChemistryChoice = {
  name: string;
  notes: string;
};

export function ChemistrySuggest({
  defaultValue = "",
  chemistries,
}: {
  defaultValue?: string;
  chemistries: ChemistryChoice[];
}) {
  const [value, setValue] = useState(defaultValue);
  const [open, setOpen] = useState(false);
  const query = value.trim().toLowerCase();
  const matches = useMemo(() => {
    if (!query) return chemistries.slice(0, 8);
    return chemistries.filter((item) => item.name.toLowerCase().includes(query) || item.notes.toLowerCase().includes(query)).slice(0, 8);
  }, [chemistries, query]);
  const selected = chemistries.find((item) => item.name.toLowerCase() === query);

  return (
    <div className="grid gap-2">
      <Field label="Chemistry">
        <TextInput
          name="chemistry"
          value={value}
          autoComplete="off"
          placeholder="Type to search, or enter a new name"
          onChange={(event) => {
            setValue(event.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
        />
      </Field>
      {open && matches.length > 0 ? (
        <ul className="z-10 max-h-64 overflow-auto border border-line bg-white text-sm shadow-sm">
          {matches.map((item) => (
            <li key={item.name}>
              <button
                type="button"
                className="block w-full px-2 py-1 text-left hover:bg-paper"
                onMouseDown={(event) => {
                  event.preventDefault();
                  setValue(item.name);
                  setOpen(false);
                }}
              >
                <span className="font-medium">{item.name}</span>
                {item.notes ? <span className="block truncate text-xs text-muted">{item.notes}</span> : null}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      {selected?.notes ? <p className="text-xs text-muted">{selected.notes}</p> : null}
      {value.trim() && !selected ? (
        <div className="border border-dashed border-line bg-paper p-2 text-xs">
          <p className="mb-2 text-muted">“{value.trim()}” is not in the list. These notes are saved with the new chemistry.</p>
          <Field label="Chemistry notes">
            <TextArea name="chemistryNotes" rows={3} placeholder="Charge voltage, cutoff, temperature range..." />
          </Field>
        </div>
      ) : null}
    </div>
  );
}
