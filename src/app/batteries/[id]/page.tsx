import Link from "next/link";
import { notFound } from "next/navigation";
import { getDb } from "@/db/client";
import { backCrumb, mergeSearchHref, readNamedPage, slicePage, withFrom } from "@/lib/paging";
import { specTone } from "@/lib/spec-color";
import { ChartSwitcher } from "@/components/chart-switch";
import { Expandable } from "@/components/expandable";
import { ConfirmButton } from "@/components/overlays";
import { RecordTestForm } from "@/components/record-test-form";
import { AccentField, DataTable, Field, Notice, PageHeader, Pager, SelectInput, StatusBadge, TextInput } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { BatteryTrendChart } from "@/components/battery-chart";
import { formatWhen } from "@/lib/format";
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
import { PackageRefLink } from "@/components/package-ref-link";
import { findPackageProfileByName, listPackageProfiles, lookupPackageThumb, packageRefData, packageThumbByName } from "@/server/packages";
import { addPhotoAction, removePhotoAction, saveCellAction, setBaselineAction, voidTestAction } from "../actions";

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
  const [locations, models, packs, instruments, batteryPackages] = await Promise.all([
    listLocations(db),
    listBatteryModels(db),
    listPacks(db),
    listInstruments(db),
    listPackageProfiles(db, "battery"),
  ]);
  const detailPath = `/batteries/${battery.id}`;
  const packagePicture = lookupPackageThumb(packageThumbByName(batteryPackages), battery.formFactor);
  const batteryPackageProfile = findPackageProfileByName(batteryPackages, battery.formFactor);
  const batteryPackageLink = batteryPackageProfile ? packageRefData(batteryPackageProfile, "battery", detailPath) : null;
  const analytics = computeBatteryAnalytics(battery.baselineTestId, battery.tests);
  const chemistry = await findChemistryByName(db, battery.chemistry);
  const testsPage = slicePage(battery.tests, readNamedPage(searchParams, "testsPage"));

  const notice = typeof searchParams.notice === "string" ? searchParams.notice : undefined;
  const error = typeof searchParams.error === "string" ? searchParams.error : undefined;

  return (
    <div className="grid gap-5">
      <PageHeader
        title={battery.code}
        lede={(
          <>
            {battery.manufacturer} {battery.model}
            {" · "}
            {batteryPackageLink ? <PackageRefLink data={batteryPackageLink} /> : (battery.formFactor || "—")}
            {" · "}
            {battery.nominalVoltageV ?? "—"} V · {battery.nominalCapacityMah ?? "—"} mAh
          </>
        )}
        crumbs={[backCrumb("Cells", "/batteries", searchParams.from), { label: battery.code }]}
        actions={<StatusBadge value={battery.status} />}
      />
      <Notice notice={notice} error={error} />
      {chemistry ? (
        <p className="text-sm">
          <Link href={withFrom(`/chemistries/${chemistry.id}`, `/batteries/${battery.id}`)} className="text-accent underline">{chemistry.name}</Link>
          {chemistry.notes ? <span className="text-muted"> · {chemistry.notes}</span> : null}
        </p>
      ) : null}

      <Expandable closedLabel="Edit" summary={<span className="text-sm font-medium">Cell details</span>}>
      <form action={saveCellAction} className="grid gap-3 md:grid-cols-3">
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
        <AccentField color={battery.accentColor} />
        <div className="flex items-end"><SubmitButton tone="quiet">Save cell</SubmitButton></div>
        <p className="md:col-span-3 text-xs text-muted">A cell that already has tests cannot be deleted. Retire it instead. The code stays stable so historical tests remain identifiable.</p>
      </form>
      </Expandable>

      <section className="border border-line bg-panel p-4">
        <h2 className="mb-3 text-sm font-semibold">Photos</h2>
        {battery.photos.length === 0 ? (
          packagePicture ? (
            <div className="mb-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={packagePicture} alt={battery.formFactor} className="h-24 w-36 border border-line bg-well object-contain" />
              <p className="mt-1 text-xs text-muted">
                Package picture for{" "}
                {batteryPackageLink ? <PackageRefLink data={batteryPackageLink} /> : battery.formFactor}.
                {" "}This cell has no photo of its own.
              </p>
            </div>
          ) : <p className="mb-3 text-sm text-muted">No photos yet. Paste an https URL; files are not stored on the server.</p>
        ) : (
          <ul className="mb-3 flex flex-wrap gap-3">
            {battery.photos.map((photo) => (
              <li key={photo.id} className="w-36 border border-line p-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={photo.url} alt={photo.caption || battery.code} className="h-24 w-full bg-well object-contain" />
                <p className="mt-1 text-xs">{photo.caption || "Untitled"}</p>
                <ConfirmButton action={removePhotoAction} title="Remove photo" body="The picture URL is removed. The file itself was never stored here." confirmLabel="Remove photo" hidden={{ batteryId: battery.id, photoId: photo.id }} tone="quiet">
                  Remove
                </ConfirmButton>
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
        <p className="callout-warn px-3 py-2 text-xs">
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
      <ChartSwitcher
        charts={[
          { id: "capacity", label: "Capacity", node: <BatteryTrendChart title="Capacity trend (mAh)" points={analytics.capacitySeries} color="#4f46e5" warnMixedConditions={analytics.hasMixedCapacityConditions} /> },
          { id: "ir", label: "Internal resistance", node: <BatteryTrendChart title="Internal resistance trend (mΩ)" points={analytics.irSeries} color="#d97706" warnMixedConditions={analytics.hasMixedIrConditions} /> },
          { id: "voltage", label: "Voltage", node: <BatteryTrendChart title="Voltage history (V)" points={analytics.voltageSeries} color="#059669" /> },
        ]}
      />

      {/* Historical test records */}
      <section>
        <h2 className="mb-2 text-sm font-semibold">
          Test history
          {testsPage.total > 0 ? <span className="ml-2 text-xs font-normal text-muted">({testsPage.total})</span> : null}
        </h2>
        {battery.tests.length === 0 ? <p className="text-sm text-muted">No tests recorded.</p> : (
          <>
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
              {testsPage.rows.map((test) => {
                const cond = formatTestConditions(test);
                const isBaseline = analytics.baselineTest?.id === test.id;
                return (
                  <tr key={test.id} className={`border-t border-line align-top ${test.voided ? "text-muted line-through" : ""}`}>
                    <td className="px-3 py-2 font-mono text-xs">
                      {formatWhen(test.testedAt, true)}
                      {isBaseline ? <div className="mt-1"><StatusBadge value="active" label="Baseline" /></div> : null}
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
                                <img src={instrument.imageUrl} alt="" className="h-6 w-6 border border-line bg-well object-contain" />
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
                        <ConfirmButton
                          action={voidTestAction}
                          title="Void this test"
                          body="The original numbers stay in the history. Record a new test if the reading should be replaced."
                          confirmLabel="Void test"
                          hidden={{ batteryId: battery.id, testId: test.id }}
                          extra={<Field label="Reason" required><TextInput name="reason" required placeholder="Why this reading is wrong" /></Field>}
                        >
                          Void
                        </ConfirmButton>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </DataTable>
          <Pager
            page={testsPage.page}
            totalPages={testsPage.totalPages}
            param="testsPage"
            href={(target) => mergeSearchHref(detailPath, searchParams, { testsPage: target }, ["testsPage"])}
          />
          </>
        )}
      </section>

      {/* Record a new test */}
      <RecordTestForm
        batteryId={battery.id}
        instruments={instruments.map((instrument) => ({ id: instrument.id, name: instrument.name, imageUrl: instrument.images[0]?.url ?? null }))}
      />
    </div>
  );
}
