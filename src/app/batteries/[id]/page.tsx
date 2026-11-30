import Link from "next/link";
import { notFound } from "next/navigation";
import { getDb } from "@/db/client";
import { specTone } from "@/lib/spec-color";
import { ParameterField } from "@/components/parameter-field";
import { DataTable, Field, Notice, PageHeader, SelectInput, TextArea, TextInput } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { BatteryTrendChart } from "@/components/battery-chart";
import { CsvAttachmentField } from "@/components/csv-attachment-field";
import {
  computeBatteryAnalytics,
  formatTestConditions,
  formatTestValue,
  getBattery,
  listBatteryModels,
  listInstruments,
  listPacks,
} from "@/server/batteries";
import { findChemistryByName } from "@/server/chemistries";
import { listLocations, locationPath } from "@/server/inventory";
import { addPhotoAction, recordTestAction, removePhotoAction, saveCellAction, setBaselineAction, voidTestAction } from "../actions";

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
  const [locations, models, packs, instruments] = await Promise.all([
    listLocations(db),
    listBatteryModels(db),
    listPacks(db),
    listInstruments(db),
  ]);
  const analytics = computeBatteryAnalytics(battery.baselineTestId, battery.tests);
  const chemistry = await findChemistryByName(db, battery.chemistry);

  const notice = typeof searchParams.notice === "string" ? searchParams.notice : undefined;
  const error = typeof searchParams.error === "string" ? searchParams.error : undefined;

  return (
    <div className="grid gap-5">
      <PageHeader
        title={battery.code}
        lede={`${battery.manufacturer} ${battery.model} · ${battery.chemistry || "chemistry unset"} · ${battery.formFactor || "—"} · ${battery.nominalVoltageV ?? "—"} V (max ${battery.maxChargeVoltageV ?? "—"} V) · ${battery.nominalCapacityMah ?? "—"} mAh`}
        actions={<Link href="/batteries" className="text-sm text-accent underline">All cells</Link>}
      />
      <Notice notice={notice} error={error} />
      {chemistry ? (
        <p className="text-sm">
          <Link href={`/chemistries/${chemistry.id}`} className="text-accent underline">{chemistry.name}</Link>
          {chemistry.notes ? <span className="text-muted"> · {chemistry.notes}</span> : null}
        </p>
      ) : null}

      <section className="border border-line bg-panel p-4">
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted">Photos</h2>
        {battery.photos.length === 0 ? <p className="text-sm text-muted">No photos yet. Paste an https URL; files are not stored on the server.</p> : (
          <ul className="mb-3 flex flex-wrap gap-3">
            {battery.photos.map((photo) => (
              <li key={photo.id} className="w-36 border border-line p-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={photo.url} alt={photo.caption || battery.code} className="h-24 w-full bg-white object-contain" />
                <p className="mt-1 text-xs">{photo.caption || "Untitled"}</p>
                <form action={removePhotoAction} className="mt-1 flex items-center gap-1">
                  <input type="hidden" name="batteryId" value={battery.id} />
                  <input type="hidden" name="photoId" value={photo.id} />
                  <label className="flex items-center gap-1 text-[11px]"><input type="checkbox" name="confirm" value="yes" /> Confirm</label>
                  <SubmitButton tone="danger">Remove</SubmitButton>
                </form>
              </li>
            ))}
          </ul>
        )}
        <form action={addPhotoAction} className="grid gap-3 md:grid-cols-3">
          <input type="hidden" name="batteryId" value={battery.id} />
          <Field label="Photo URL"><TextInput name="url" type="url" required placeholder="https://" /></Field>
          <Field label="Caption"><TextInput name="caption" /></Field>
          <div className="flex items-end"><SubmitButton tone="quiet">Add photo</SubmitButton></div>
        </form>
      </section>

      {/* Latest Characteristics & Retention Summary */}
      <section className="grid gap-3 md:grid-cols-4">
        <div className={`border p-3 ${specTone({ unit: "V", label: "voltage" }).card}`}>
          <p className="text-xs uppercase tracking-wide text-muted">Latest voltage</p>
          <p className="mt-1 font-mono text-lg font-semibold">
            {analytics.latestVoltage ? `${analytics.latestVoltage.voltageV} V` : "—"}
          </p>
          <p className="text-xs text-muted">
            {analytics.latestVoltage ? analytics.latestVoltage.testedAt.toISOString().slice(0, 10) : "No readings"}
          </p>
        </div>
        <div className={`border p-3 ${specTone({ unit: "mΩ", label: "resistance" }).card}`}>
          <p className="text-xs uppercase tracking-wide text-muted">Latest internal resistance</p>
          <p className="mt-1 font-mono text-lg font-semibold">
            {analytics.latestIr ? `${analytics.latestIr.internalResistanceMohm} mΩ` : "—"}
          </p>
          <p className="text-xs text-muted">
            {analytics.latestIr
              ? `${analytics.latestIr.testedAt.toISOString().slice(0, 10)}${analytics.latestIr.voltageV ? ` @ ${analytics.latestIr.voltageV} V` : ""}`
              : "No readings"}
          </p>
        </div>
        <div className={`border p-3 ${specTone({ unit: "mAh", label: "capacity" }).card}`}>
          <p className="text-xs uppercase tracking-wide text-muted">Latest capacity</p>
          <p className="mt-1 font-mono text-lg font-semibold">
            {analytics.latestCapacity ? `${analytics.latestCapacity.capacityMah} mAh` : "—"}
          </p>
          <p className="text-xs text-muted">
            {analytics.latestCapacity
              ? `${analytics.latestCapacity.testedAt.toISOString().slice(0, 10)}${analytics.latestCapacity.energyWh ? ` · ${analytics.latestCapacity.energyWh} Wh` : ""}`
              : "No capacity tests"}
          </p>
        </div>
        <div className={`border p-3 ${specTone({ unit: "%", label: "retention" }).card}`}>
          <p className="text-xs uppercase tracking-wide text-muted">Capacity retention</p>
          <p className="mt-1 font-mono text-lg font-semibold">
            {analytics.retentionPct !== null ? `${analytics.retentionPct}%` : "—"}
          </p>
          <p className="text-xs text-muted">
            {analytics.baselineTest
              ? `vs ${analytics.baselineTest.testedAt.toISOString().slice(0, 10)} (${analytics.baselineTest.capacityMah} mAh)`
              : "No baseline test"}
          </p>
        </div>
      </section>

      {!analytics.conditionsMatch ? (
        <p className="border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900">
          Condition mismatch: the latest capacity test and selected baseline test were performed under different measurement conditions (current, cutoff, method, or notes). Do not treat them as directly equivalent.
        </p>
      ) : null}

      {/* Baseline test selector */}
      {analytics.capacityTests.length > 0 ? (
        <form action={setBaselineAction} className="flex flex-wrap items-end gap-3 border border-line bg-panel p-4">
          <input type="hidden" name="batteryId" value={battery.id} />
          <div className="min-w-[16rem] flex-1">
            <Field label="Baseline capacity test for retention">
              <SelectInput name="baselineTestId" defaultValue={analytics.baselineTest ? String(analytics.baselineTest.id) : ""}>
                {analytics.capacityTests.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.testedAt.toISOString().slice(0, 10)} — {t.capacityMah} mAh
                    {t.dischargeCurrentA ? ` @ ${t.dischargeCurrentA} A` : ""}
                    {t.cutoffVoltageV ? ` (cutoff ${t.cutoffVoltageV} V)` : ""}
                    {t.conditions ? ` · ${t.conditions}` : ""}
                  </option>
                ))}
              </SelectInput>
            </Field>
          </div>
          <SubmitButton tone="quiet">Set baseline</SubmitButton>
        </form>
      ) : null}

      {/* Interactive Trend Charts */}
      <section className="grid gap-4 lg:grid-cols-3">
        <BatteryTrendChart
          title="Capacity trend (mAh)"
          points={analytics.capacitySeries}
          color="#4f46e5"
          warnMixedConditions={analytics.hasMixedCapacityConditions}
        />
        <BatteryTrendChart
          title="Internal resistance trend (mΩ)"
          points={analytics.irSeries}
          color="#d97706"
          warnMixedConditions={analytics.hasMixedIrConditions}
        />
        <BatteryTrendChart
          title="Voltage history (V)"
          points={analytics.voltageSeries}
          color="#059669"
        />
      </section>

      {/* Edit cell metadata */}
      <form action={saveCellAction} className="grid gap-3 border border-line bg-panel p-4 md:grid-cols-3">
        <h2 className="md:col-span-3 text-sm font-semibold uppercase tracking-wide text-muted">Cell details</h2>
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
        <Field label="Source / Supplier"><TextInput name="source" defaultValue={battery.source} /></Field>
        <Field label="Pack">
          <SelectInput name="packId" defaultValue={battery.packId ? String(battery.packId) : ""}>
            <option value="">None</option>
            {packs.map((pack) => (
              <option key={pack.id} value={pack.id}>{pack.name}</option>
            ))}
          </SelectInput>
        </Field>
        <Field label="Or a new pack name"><TextInput name="newPackName" placeholder="BenchPack-3S1P" /></Field>
        <Field label="Notes"><TextInput name="notes" defaultValue={battery.notes} /></Field>
        <div className="flex items-end"><SubmitButton tone="quiet">Save cell</SubmitButton></div>
        <p className="md:col-span-3 text-xs text-muted">A cell that already has tests cannot be deleted. Retire it instead. The code stays stable so historical tests remain identifiable.</p>
      </form>

      {/* Historical test records */}
      <section>
        <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-muted">Test history</h2>
        {battery.tests.length === 0 ? <p className="text-sm text-muted">No tests recorded.</p> : (
          <DataTable>
            <thead className="bg-paper text-left text-xs uppercase tracking-wide text-muted">
              <tr>
                <th className="px-3 py-2">Tested</th>
                <th className="px-3 py-2">Kind</th>
                <th className="px-3 py-2">Result</th>
                <th className="px-3 py-2">Instruments</th>
                <th className="px-3 py-2">Conditions</th>
                <th className="px-3 py-2">Notes &amp; attachments</th>
                <th className="px-3 py-2">Record</th>
              </tr>
            </thead>
            <tbody>
              {battery.tests.map((test) => {
                const cond = formatTestConditions(test);
                const isBaseline = analytics.baselineTest?.id === test.id;
                return (
                  <tr key={test.id} className={`border-t border-line align-top ${test.voided ? "text-muted line-through" : ""}`}>
                    <td className="px-3 py-2 font-mono text-xs">
                      {test.testedAt.toISOString().replace("T", " ").slice(0, 16)}
                      {isBaseline ? <div className="font-sans font-semibold text-accent">BASELINE</div> : null}
                    </td>
                    <td className="px-3 py-2">{test.kind.replaceAll("_", " ")}</td>
                    <td className="px-3 py-2 font-mono">{formatTestValue(test)}</td>
                    <td className="px-3 py-2 text-xs">
                      {test.instruments.length > 0 ? (
                        <span className="flex flex-col gap-1">
                          {test.instruments.map((instrument) => (
                            <span key={instrument.name} className="inline-flex items-center gap-1.5">
                              {instrument.imageUrl ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img src={instrument.imageUrl} alt="" className="h-6 w-6 border border-line bg-white object-contain" />
                              ) : null}
                              {instrument.name}
                            </span>
                          ))}
                        </span>
                      ) : test.equipment || "—"}
                    </td>
                    <td className="px-3 py-2 text-xs">{cond || "—"}</td>
                    <td className="px-3 py-2 text-xs">
                      <div>{test.notes || "—"}{test.voided ? ` (Voided: ${test.voidReason})` : ""}</div>
                      {test.attachmentUrl ? (
                        <a href={test.attachmentUrl} target="_blank" rel="noreferrer" className="text-accent underline">Attachment link</a>
                      ) : null}
                      {test.attachmentCsv ? (
                        <details className="mt-1">
                          <summary className="cursor-pointer text-accent underline">CSV data</summary>
                          <pre className="mt-1 max-h-28 overflow-auto border border-line bg-paper p-2 font-mono text-[11px]">{test.attachmentCsv}</pre>
                        </details>
                      ) : null}
                    </td>
                    <td className="px-3 py-2">
                      {test.voided ? "Voided" : (
                        <form action={voidTestAction} className="flex gap-2">
                          <input type="hidden" name="batteryId" value={battery.id} />
                          <input type="hidden" name="testId" value={test.id} />
                          <TextInput name="reason" required placeholder="Reason" className="max-w-[9rem]" />
                          <SubmitButton tone="danger">Void</SubmitButton>
                        </form>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </DataTable>
        )}
      </section>

      {/* Record a new test */}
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
        <ParameterField unit="°C" label="temperature"><Field label="Temperature (°C)"><TextInput name="temperatureC" inputMode="decimal" placeholder="23.5" className="font-mono" /></Field></ParameterField>

        <ParameterField unit="V" label="voltage"><Field label="Voltage / IR test voltage (V)"><TextInput name="voltageV" inputMode="decimal" className="font-mono" /></Field></ParameterField>
        <ParameterField unit="mΩ" label="resistance"><Field label="Internal resistance (mΩ)"><TextInput name="internalResistanceMohm" inputMode="decimal" className="font-mono" /></Field></ParameterField>
        <ParameterField unit="mAh" label="capacity"><Field label="Capacity (mAh)"><TextInput name="capacityMah" inputMode="decimal" className="font-mono" /></Field></ParameterField>

        <ParameterField unit="Wh" label="energy"><Field label="Energy (Wh, capacity)"><TextInput name="energyWh" inputMode="decimal" className="font-mono" /></Field></ParameterField>
        <ParameterField unit="A" label="current"><Field label="Discharge current (A, capacity)"><TextInput name="dischargeCurrentA" inputMode="decimal" className="font-mono" /></Field></ParameterField>
        <Field label="Duration (min, capacity)"><TextInput name="durationMinutes" inputMode="decimal" className="font-mono" /></Field>

        <ParameterField unit="V" label="voltage"><Field label="Starting voltage (V, capacity)"><TextInput name="startingVoltageV" inputMode="decimal" className="font-mono" /></Field></ParameterField>
        <ParameterField unit="V" label="voltage"><Field label="Cutoff voltage (V, capacity)"><TextInput name="cutoffVoltageV" inputMode="decimal" className="font-mono" /></Field></ParameterField>
        <fieldset className="md:col-span-3 grid gap-2 border border-line p-3">
          <legend className="px-1 text-xs font-medium uppercase tracking-wide text-muted">Instruments</legend>
          {instruments.length === 0 ? <p className="text-sm text-muted">No saved instruments yet. Type a new name below.</p> : (
            <div className="flex flex-wrap gap-3">
              {instruments.map((instrument) => (
                <label key={instrument.id} className="flex items-center gap-2 text-sm">
                  <input type="checkbox" name="instrumentId" value={instrument.id} />
                  {instrument.images[0] ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={instrument.images[0].url} alt="" className="h-8 w-8 border border-line bg-white object-contain" />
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

        <Field label="Custom label"><TextInput name="customLabel" /></Field>
        <Field label="Custom value"><TextInput name="customValue" inputMode="decimal" className="font-mono" /></Field>
        <Field label="Custom unit"><TextInput name="customUnit" /></Field>

        <CsvAttachmentField />
        <Field label="Notes"><TextArea name="notes" rows={2} /></Field>
        <div className="md:col-span-3 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-muted">Saved measurements cannot be edited. If a reading was wrong, void it and record a new test.</p>
          <SubmitButton>Record test</SubmitButton>
        </div>
      </form>
    </div>
  );
}
