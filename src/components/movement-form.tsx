"use client";

import { useState } from "react";
import { Field, Hint, SelectInput, TextInput } from "@/components/ui";
import { PartPicker } from "@/components/part-picker";
import { SubmitButton } from "@/components/submit-button";
import { movementAction } from "@/app/inventory/actions";

export function MovementForm({
  parts,
  locations,
  returnTo,
  tab = "stock",
  defaultPartId = "",
}: {
  parts: { id: number; label: string; detail?: string }[];
  locations: { id: number; path: string }[];
  returnTo?: string;
  tab?: string;
  defaultPartId?: string;
}) {
  const [kind, setKind] = useState("receive");
  const needsFrom = kind === "consume" || kind === "move";
  const needsTo = kind === "receive" || kind === "move" || kind === "adjust";
  return (
    <form action={movementAction} className="grid gap-3">
      {returnTo ? <input type="hidden" name="returnTo" value={returnTo} /> : null}
      <input type="hidden" name="tab" value={tab} />
      <Field label="Kind">
        <SelectInput name="kind" value={kind} onChange={(event) => setKind(event.target.value)}>
          <option value="receive">Receive</option>
          <option value="consume">Consume</option>
          <option value="move">Move</option>
          <option value="adjust">Adjust by a signed amount</option>
        </SelectInput>
      </Field>
      <Field label="Component" required>
        <PartPicker name="componentId" parts={parts} required defaultValue={defaultPartId} />
      </Field>
      <div className="grid grid-cols-2 gap-2">
        <Field
          label="Quantity"
          required
          hint={kind === "adjust" ? "Adjustments may be negative. The resulting quantity cannot go below zero." : undefined}
        >
          <TextInput name="quantity" required inputMode="decimal" placeholder={kind === "adjust" ? "10 or -2" : "10"} />
        </Field>
        <Field label="Unit">
          <TextInput name="unit" defaultValue="pcs" placeholder="pcs, m, g" />
        </Field>
      </div>
      {needsFrom ? (
        <Field label="From location" required>
          <SelectInput name="fromLocationId" defaultValue="" required>
            <option value="" disabled>Choose a source</option>
            {locations.map((location) => (
              <option key={location.id} value={location.id}>{location.path}</option>
            ))}
          </SelectInput>
        </Field>
      ) : (
        <input type="hidden" name="fromLocationId" value="" />
      )}
      {needsTo ? (
        <Field label="To location" required={kind !== "adjust"}>
          <SelectInput name="toLocationId" defaultValue="" required={kind !== "adjust"}>
            <option value="">None</option>
            {locations.map((location) => (
              <option key={location.id} value={location.id}>{location.path}</option>
            ))}
          </SelectInput>
        </Field>
      ) : (
        <input type="hidden" name="toLocationId" value="" />
      )}
      <Field label="Note"><TextInput name="note" /></Field>
      {kind === "adjust" ? <Hint text="Receive and adjust use the destination. Consume uses the source. A move needs both." /> : null}
      <SubmitButton>Record movement</SubmitButton>
    </form>
  );
}
