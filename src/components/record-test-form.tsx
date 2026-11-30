"use client";

import { useMemo, useState } from "react";
import { Field, SelectInput, TextArea, TextInput } from "@/components/ui";
import { ParameterField } from "@/components/parameter-field";
import { CsvAttachmentField } from "@/components/csv-attachment-field";
import { SubmitButton } from "@/components/submit-button";
import { recordTestAction } from "@/app/batteries/actions";

type Instrument = { id: number; name: string; imageUrl?: string | null };

export function RecordTestForm({
  batteryId,
  instruments,
}: {
  batteryId: number;
  instruments: Instrument[];
}) {
  const [kind, setKind] = useState("voltage");
  const showVoltage = kind === "voltage" || kind === "internal_resistance";
  const showIr = kind === "internal_resistance";
  const showCapacity = kind === "capacity";
  const showCustom = kind === "custom";
  const heading = useMemo(() => {
    if (kind === "capacity") return "Capacity fields stay with this test. Voltage and resistance fields are hidden.";
    if (kind === "internal_resistance") return "Record the resistance and the voltage it was measured at.";
    if (kind === "custom") return "Use a label, value, and unit for a measurement the other kinds do not cover.";
    return "Record the open-circuit or resting voltage.";
  }, [kind]);

  return (
    <form action={recordTestAction} className="grid gap-3 rounded-lg border border-line bg-panel p-4 md:grid-cols-3">
      <h2 className="text-sm font-semibold text-ink md:col-span-3">Record a test</h2>
      <input type="hidden" name="batteryId" value={batteryId} />
      <Field label="Tested at" required><TextInput name="testedAt" type="datetime-local" required /></Field>
      <Field label="Kind">
        <SelectInput name="kind" value={kind} onChange={(event) => setKind(event.target.value)}>
          <option value="voltage">Voltage</option>
          <option value="internal_resistance">Internal resistance</option>
          <option value="capacity">Capacity</option>
          <option value="custom">Custom</option>
        </SelectInput>
      </Field>
      <ParameterField unit="°C" label="temperature"><Field label="Temperature"><TextInput name="temperatureC" inputMode="decimal" suffix="°C" placeholder="23.5" /></Field></ParameterField>
      <p className="text-xs text-muted md:col-span-3">{heading}</p>
      {showVoltage ? <ParameterField unit="V" label="voltage"><Field label="Voltage"><TextInput name="voltageV" inputMode="decimal" suffix="V" /></Field></ParameterField> : null}
      {showIr ? <ParameterField unit="mΩ" label="resistance"><Field label="Internal resistance"><TextInput name="internalResistanceMohm" inputMode="decimal" suffix="mΩ" /></Field></ParameterField> : null}
      {showCapacity ? (
        <>
          <ParameterField unit="mAh" label="capacity"><Field label="Capacity"><TextInput name="capacityMah" inputMode="decimal" suffix="mAh" /></Field></ParameterField>
          <ParameterField unit="Wh" label="energy"><Field label="Energy"><TextInput name="energyWh" inputMode="decimal" suffix="Wh" /></Field></ParameterField>
          <ParameterField unit="A" label="current"><Field label="Discharge current"><TextInput name="dischargeCurrentA" inputMode="decimal" suffix="A" /></Field></ParameterField>
          <Field label="Duration"><TextInput name="durationMinutes" inputMode="decimal" suffix="min" /></Field>
          <ParameterField unit="V" label="voltage"><Field label="Starting voltage"><TextInput name="startingVoltageV" inputMode="decimal" suffix="V" /></Field></ParameterField>
          <ParameterField unit="V" label="voltage"><Field label="Cutoff voltage"><TextInput name="cutoffVoltageV" inputMode="decimal" suffix="V" /></Field></ParameterField>
        </>
      ) : null}
      {showCustom ? (
        <>
          <Field label="Custom label"><TextInput name="customLabel" /></Field>
          <Field label="Custom value"><TextInput name="customValue" inputMode="decimal" /></Field>
          <Field label="Custom unit"><TextInput name="customUnit" /></Field>
        </>
      ) : null}
      <fieldset className="grid gap-2 rounded-md border border-line p-3 md:col-span-3">
        <legend className="px-1 text-sm font-medium">Instruments</legend>
        {instruments.length === 0 ? <p className="text-sm text-muted">No saved instruments yet. Type a new name below.</p> : (
          <div className="flex flex-wrap gap-3">
            {instruments.map((instrument) => (
              <label key={instrument.id} className="flex items-center gap-2 text-sm">
                <input type="checkbox" name="instrumentId" value={instrument.id} />
                {instrument.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={instrument.imageUrl} alt="" className="h-8 w-8 rounded border border-line bg-panel object-contain" />
                ) : null}
                {instrument.name}
              </label>
            ))}
          </div>
        )}
        <Field label="Add another instrument for this test">
          <TextInput name="newInstrument" placeholder="Fluke 87V" />
        </Field>
      </fieldset>
      <Field label="Measurement method"><TextInput name="method" placeholder="4-wire AC 1kHz, CC discharge..." /></Field>
      <Field label="Conditions"><TextInput name="conditions" placeholder="0.5A CC @ 25C, rested 24h..." /></Field>
      <Field label="Attachment URL"><TextInput name="attachmentUrl" type="url" placeholder="https://" /></Field>
      <CsvAttachmentField />
      <Field label="Notes"><TextArea name="notes" rows={2} /></Field>
      <div className="flex flex-wrap items-center justify-between gap-3 md:col-span-3">
        <p className="text-xs text-muted">Saved measurements cannot be edited. If a reading was wrong, void it and record a new test.</p>
        <SubmitButton>Record test</SubmitButton>
      </div>
    </form>
  );
}
