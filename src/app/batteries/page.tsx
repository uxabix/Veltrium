import Link from "next/link";
import { getDb } from "@/db/client";
import { DataTable, EmptyState, Field, Notice, PageHeader, SelectInput, TextArea, TextInput } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { listAttributeDefinitions } from "@/server/catalog";
import { listBatteryModels, listBatteries, listModelAttributes } from "@/server/batteries";
import { listLocations, locationPath } from "@/server/inventory";
import { modelAttributesAction, saveCellAction, saveModelAction } from "./actions";

export const dynamic = "force-dynamic";

export default async function BatteriesPage({
  searchParams,
}: {
  searchParams: Record<string, string | string[] | undefined>;
}) {
  const db = await getDb();
  const [models, cells, locations, definitions] = await Promise.all([
    listBatteryModels(db),
    listBatteries(db),
    listLocations(db),
    listAttributeDefinitions(db, "battery_model"),
  ]);
  const attributeRows = await Promise.all(models.map(async (model) => [model.id, await listModelAttributes(db, model.id)] as const));
  const attributes = new Map(attributeRows);
  const notice = typeof searchParams.notice === "string" ? searchParams.notice : undefined;
  const error = typeof searchParams.error === "string" ? searchParams.error : undefined;

  return (
    <div className="grid gap-6">
      <PageHeader
        title="Battery lab"
        lede="Manufacturer models and the individual cells you test. Measurement history is kept even when a reading is later voided."
      />
      <Notice notice={notice} error={error} />
      <section>
        <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-muted">Cells</h2>
        {cells.length === 0 ? (
          <EmptyState>No battery cells recorded yet.</EmptyState>
        ) : (
          <DataTable>
            <thead className="bg-paper text-left text-xs uppercase tracking-wide text-muted">
              <tr>
                <th className="px-3 py-2">Code</th>
                <th className="px-3 py-2">Model</th>
                <th className="px-3 py-2">Status</th>
                <th className="px-3 py-2">Location</th>
              </tr>
            </thead>
            <tbody>
              {cells.map((cell) => (
                <tr key={cell.id} className="border-t border-line">
                  <td className="px-3 py-2 font-mono text-xs">
                    <Link href={`/batteries/${cell.id}`} className="text-accent underline">{cell.code}</Link>
                  </td>
                  <td className="px-3 py-2">{cell.manufacturer} {cell.model}</td>
                  <td className="px-3 py-2">{cell.status.replace("_", " ")}</td>
                  <td className="px-3 py-2">{cell.locationName ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </DataTable>
        )}
      </section>
      <form action={saveCellAction} className="grid gap-3 border border-line bg-panel p-4 md:grid-cols-3">
        <h2 className="md:col-span-3 text-sm font-semibold uppercase tracking-wide text-muted">Add a cell</h2>
        <Field label="Code"><TextInput name="code" required className="font-mono" /></Field>
        <Field label="Model">
          <SelectInput name="batteryModelId" required defaultValue="">
            <option value="" disabled>Choose a model</option>
            {models.filter((model) => model.lifecycle === "active").map((model) => (
              <option key={model.id} value={model.id}>{model.manufacturer} {model.model}</option>
            ))}
          </SelectInput>
        </Field>
        <Field label="Status">
          <SelectInput name="status" defaultValue="stored">
            <option value="stored">Stored</option>
            <option value="in_service">In service</option>
            <option value="retired">Retired</option>
          </SelectInput>
        </Field>
        <Field label="Location">
          <SelectInput name="locationId" defaultValue="">
            <option value="">None</option>
            {locations.map((location) => (
              <option key={location.id} value={location.id}>{locationPath(locations, location.id)}</option>
            ))}
          </SelectInput>
        </Field>
        <Field label="Acquired on"><TextInput name="acquiredOn" type="date" /></Field>
        <Field label="Notes"><TextInput name="notes" /></Field>
        <SubmitButton>Add cell</SubmitButton>
      </form>

      <section className="grid gap-4">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">Models</h2>
        {models.map((model) => (
          <form id={`model-${model.id}`} key={model.id} action={modelAttributesAction} className="border border-line bg-panel p-4">
            <p className="font-medium">{model.manufacturer} {model.model}</p>
            <p className="font-mono text-xs text-muted">
              {model.chemistry || "chemistry unset"} · {model.formFactor || "form factor unset"} · {model.nominalVoltageV ?? "—"} V · {model.nominalCapacityMah ?? "—"} mAh · {model.lifecycle}
            </p>
            {definitions.length > 0 ? (
              <div className="mt-3 grid gap-3 md:grid-cols-3">
                <input type="hidden" name="id" value={model.id} />
                <input type="hidden" name="version" value={model.version} />
                {definitions.map((definition) => {
                  const current = attributes.get(model.id)?.find((value) => value.definitionId === definition.id);
                  const text = definition.dataType === "number" ? current?.valueNumber ?? "" : definition.dataType === "boolean" ? (current?.valueBoolean ? "true" : current?.valueBoolean === false ? "false" : "") : current?.valueText ?? "";
                  return (
                    <Field key={definition.id} label={definition.label}>
                      <TextInput name={`attr_${definition.id}`} defaultValue={text} />
                    </Field>
                  );
                })}
                <div className="flex items-end"><SubmitButton tone="quiet">Save extra specifications</SubmitButton></div>
              </div>
            ) : null}
          </form>
        ))}
        <form action={saveModelAction} className="grid gap-3 border border-line bg-panel p-4 md:grid-cols-3">
          <h2 className="md:col-span-3 text-sm font-semibold uppercase tracking-wide text-muted">Add a model</h2>
          <Field label="Manufacturer"><TextInput name="manufacturer" /></Field>
          <Field label="Model"><TextInput name="model" required /></Field>
          <Field label="Chemistry"><TextInput name="chemistry" placeholder="NMC, LFP, alkaline" /></Field>
          <Field label="Form factor"><TextInput name="formFactor" placeholder="18650, AA" /></Field>
          <Field label="Nominal voltage (V)"><TextInput name="nominalVoltageV" inputMode="decimal" className="font-mono" /></Field>
          <Field label="Nominal capacity (mAh)"><TextInput name="nominalCapacityMah" inputMode="decimal" className="font-mono" /></Field>
          <Field label="Notes"><TextArea name="notes" rows={2} /></Field>
          <input type="hidden" name="lifecycle" value="active" />
          <div className="flex items-end"><SubmitButton>Save model</SubmitButton></div>
        </form>
      </section>
    </div>
  );
}
