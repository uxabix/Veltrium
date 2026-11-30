"use client";

import { useState } from "react";
import { Field, TextInput } from "@/components/ui";
import { slugCode } from "@/lib/format";

export function SpecIdentityFields() {
  const [label, setLabel] = useState("");
  const [code, setCode] = useState("");
  const [touched, setTouched] = useState(false);
  const value = touched ? code : slugCode(label);
  return (
    <>
      <Field label="Label" required>
        <TextInput name="label" required value={label} onChange={(event) => setLabel(event.target.value)} />
      </Field>
      <Field label="Code" required hint="Built from the label. Edit it if the stored code should differ.">
        <TextInput
          name="code"
          required
          value={value}
          onChange={(event) => {
            setTouched(true);
            setCode(event.target.value);
          }}
          placeholder="voltage_rating"
          className="font-mono"
        />
      </Field>
    </>
  );
}

export function SpecTypeFields() {
  const [type, setType] = useState("number");
  return (
    <>
      <Field label="Data type">
        <select name="dataType" value={type} onChange={(event) => setType(event.target.value)} className="w-full rounded-md border border-line bg-panel px-2.5 py-1.5 text-sm">
          <option value="number">Number</option>
          <option value="text">Text</option>
          <option value="boolean">Yes / no</option>
          <option value="enum">List of options</option>
        </select>
      </Field>
      {type === "number" ? <Field label="Unit"><TextInput name="unit" placeholder="V, Ω, µF" /></Field> : <input type="hidden" name="unit" value="" />}
      {type === "enum" ? <Field label="Options" required><TextInput name="options" placeholder="Comma-separated" required /></Field> : <input type="hidden" name="options" value="" />}
    </>
  );
}
