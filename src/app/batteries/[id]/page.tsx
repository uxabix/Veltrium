import Link from "next/link";
import { notFound } from "next/navigation";
import { getDb } from "@/db/client";
import { DataTable, Field, Notice, PageHeader, SelectInput, TextArea, TextInput } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { formatTestValue, getBattery } from "@/server/batteries";
import { listLocations, locationPath } from "@/server/inventory";
import { listBatteryModels } from "@/server/batteries";
import { recordTestAction, saveCellAction, voidTestAction } from "../actions";

export const dynamic = "force-dynamic";

export default async function BatteryPage({
  params,
  searchParams,
}: {
  params: { id: string };
  searchParams: Record<string, string | string[] | undefined>;
}) {
  const id = Number(params.id);
  if (!Number.isInteger(id)) notFound();
  const db = await getDb();
  const battery = await getBattery(db, id);
  if (!battery) notFound();
  const [locations, models] = await Promise.all([listLocations(db), listBatteryModels(db)]);
  const notice = typeof searchParams.notice === "string" ? searchParams.notice : undefined;
  const error = typeof searchParams.error === "string" ? searchParams.error : undefined;

  return (
    <div className="grid gap-5">
      <PageHeader
        title={battery.code}
        lede={`${battery.manufacturer} ${battery.model} · ${battery.chemistry || "chemistry unset"} · ${battery.nominalVoltageV ?? "—"} V · ${battery.nominalCapacityMah ?? "—"} mAh`}
        actions={<Link href="/batteries" className="text-sm text-accent underline">All cells</Link>}
      />
      <Notice notice={notice} error={error} />
      <form action={saveCellAction} className="grid gap-3 border border-line bg-panel p-4 md:grid-cols-3">
        <input type="hidden" name="id" value={battery.id} />
        <input type="hidden" name="version" value={battery.version} />
        <input type="hidden" name="code" value={battery.code} />
        <Field label="Model">
          <SelectInput name="batteryModelId" defaultValue={String(battery.batteryModelId)}>
            {models.map((model) => (
              <option key={model.id} value={model.id}>{model.manufacturer} {model.model}</option>
            ))}
          </SelectInput>
        </Field>
        <Field label="Status">
          <SelectInput name="status" defaultValue={battery.status}>
            <option value="stored">Stored</option>
            <option value="in_service">In service</option>
            <option value="retired">Retired</option>
          </SelectInput>
        </Field>
        <Field label="Location">
          <SelectInput name="locationId" defaultValue={battery.locationId ? String(battery.locationId) : ""}>
            <option value="">None</option>
            {locations.map((location) => (
              <option key={location.id} value={location.id}>{locationPath(locations, location.id)}</option>
            ))}
          </SelectInput>
        </Field>
        <Field label="Acquired on"><TextInput name="acquiredOn" type="date" defaultValue={battery.acquiredOn ?? ""} /></Field>
        <Field label="Notes"><TextInput name="notes" defaultValue={battery.notes} /></Field>
        <div className="flex items-end"><SubmitButton tone="quiet">Save cell</SubmitButton></div>
        <p className="md:col-span-3 text-xs text-muted">A cell that already has tests cannot be deleted. Retire it instead. The code stays stable so historical tests remain identifiable.</p>
      </form>

      <section>
        <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-muted">Test history</h2>
        {battery.tests.length === 0 ? <p className="text-sm text-muted">No tests recorded.</p> : (
          <DataTable>
            <thead className="bg-paper text-left text-xs uppercase tracking-wide text-muted">
              <tr>
                <th className="px-3 py-2">Tested</th>
                <th className="px-3 py-2">Kind</th>
                <th className="px-3 py-2">Result</th>
                <th className="px-3 py-2">Notes</th>
                <th className="px-3 py-2">Record</th>
              </tr>
            </thead>
            <tbody>
              {battery.tests.map((test) => (
                <tr key={test.id} className={`border-t border-line ${test.voided ? "text-muted" : ""}`}>
                  <td className="px-3 py-2 font-mono text-xs">{test.testedAt.toISOString().replace("T", " ").slice(0, 16)}</td>
                  <td className="px-3 py-2">{test.kind.replaceAll("_", " ")}</td>
                  <td className="px-3 py-2 font-mono">{formatTestValue(test)}</td>
                  <td className="px-3 py-2">{test.notes || "—"}{test.voided ? ` Voided: ${test.voidReason}` : ""}</td>
                  <td className="px-3 py-2">
                    {test.voided ? "Voided" : (
                      <form action={voidTestAction} className="flex gap-2">
                        <input type="hidden" name="batteryId" value={battery.id} />
                        <input type="hidden" name="testId" value={test.id} />
                        <TextInput name="reason" required placeholder="Reason" className="max-w-[10rem]" />
                        <SubmitButton tone="danger">Void</SubmitButton>
                      </form>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </DataTable>
        )}
      </section>

      <form action={recordTestAction} className="grid gap-3 border border-line bg-panel p-4 md:grid-cols-3">
        <h2 className="md:col-span-3 text-sm font-semibold uppercase tracking-wide text-muted">Record a test</h2>
        <input type="hidden" name="batteryId" value={battery.id} />
        <Field label="Tested at"><TextInput name="testedAt" type="datetime-local" required /></Field>
        <Field label="Kind">
          <SelectInput name="kind" defaultValue="voltage">
            <option value="voltage">Voltage</option>
            <option value="internal_resistance">Internal resistance</option>
            <option value="capacity">Capacity</option>
            <option value="custom">Custom</option>
          </SelectInput>
        </Field>
        <Field label="Voltage (V)"><TextInput name="voltageV" inputMode="decimal" className="font-mono" /></Field>
        <Field label="Internal resistance (mΩ)"><TextInput name="internalResistanceMohm" inputMode="decimal" className="font-mono" /></Field>
        <Field label="Capacity (mAh)"><TextInput name="capacityMah" inputMode="decimal" className="font-mono" /></Field>
        <Field label="Custom label"><TextInput name="customLabel" /></Field>
        <Field label="Custom value"><TextInput name="customValue" inputMode="decimal" className="font-mono" /></Field>
        <Field label="Custom unit"><TextInput name="customUnit" /></Field>
        <Field label="Notes"><TextArea name="notes" rows={2} /></Field>
        <div className="flex items-end"><SubmitButton>Record test</SubmitButton></div>
        <p className="md:col-span-3 text-xs text-muted">Fill the fields that match the selected kind. Saved measurements cannot be edited. If a reading was wrong, void it and record a new test.</p>
      </form>
    </div>
  );
}
