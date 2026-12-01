import Link from "next/link";
import { getDb } from "@/db/client";
import { ActionPanel } from "@/components/overlays";
import { Thumb } from "@/components/thumb";
import { DataTable, EmptyState, Field, Notice, PageHeader, Pager, SelectInput, StatusBadge, TabLinks, TextArea, TextInput } from "@/components/ui";
import { readPage, slicePage, withFrom } from "@/lib/paging";
import { SubmitButton } from "@/components/submit-button";
import { listAttributeDefinitions } from "@/server/catalog";
import { listBatteriesWithLatest, listBatteryModels, listModelAttributes, listPacks } from "@/server/batteries";
import { listLocations, locationPath } from "@/server/inventory";
import { listChemistries } from "@/server/chemistries";
import { listPackageProfiles, lookupPackageThumb, packageThumbByName } from "@/server/packages";
import { modelAttributesAction, saveCellAction, saveModelAction } from "./actions";
import { ChemistrySuggest } from "@/components/chemistry-suggest";
import { PackageSuggest } from "@/components/package-suggest";
import { Expandable } from "@/components/expandable";
import { ParameterField } from "@/components/parameter-field";
import { specTone } from "@/lib/spec-color";

export const dynamic = "force-dynamic";

export default async function BatteriesPage({
  searchParams,
}: {
  searchParams: Record<string, string | string[] | undefined>;
}) {
  const db = await getDb();
  const [models, cells, locations, definitions, packs, batteryPackages, chemistries] = await Promise.all([
    listBatteryModels(db),
    listBatteriesWithLatest(db),
    listLocations(db),
    listAttributeDefinitions(db, "battery_model"),
    listPacks(db),
    listPackageProfiles(db, "battery"),
    listChemistries(db),
  ]);
  const attributeRows = await Promise.all(models.map(async (model) => [model.id, await listModelAttributes(db, model.id)] as const));
  const attributes = new Map(attributeRows);
  const chemistryChoices = chemistries.map((chemistry) => ({ name: chemistry.name, notes: chemistry.notes }));
  const batteryThumbs = packageThumbByName(batteryPackages);
  const packageChoices = batteryPackages.map((profile) => ({
    name: profile.name,
    dimensions: profile.dimensions,
    notes: profile.notes,
    images: profile.images.map((image) => ({ url: image.url, caption: image.caption })),
  }));
  const notice = typeof searchParams.notice === "string" ? searchParams.notice : undefined;
  const error = typeof searchParams.error === "string" ? searchParams.error : undefined;
  const view = searchParams.view === "models" ? "models" : "cells";
  const statusFilter = typeof searchParams.status === "string" ? searchParams.status : "";
  const chemistryFilter = typeof searchParams.chemistry === "string" ? searchParams.chemistry : "";
  const packFilter = typeof searchParams.pack === "string" ? searchParams.pack : "";
  const shownCells = cells.filter((cell) => {
    if (statusFilter && cell.status !== statusFilter) return false;
    if (chemistryFilter && cell.chemistry !== chemistryFilter) return false;
    if (packFilter && String(cell.packId ?? "") !== packFilter) return false;
    return true;
  });
  const cellPage = slicePage(shownCells, readPage(searchParams.page));
  const modelPage = slicePage(models, readPage(searchParams.page));
  const pageHref = (target: number) => {
    const params = new URLSearchParams();
    if (view === "models") params.set("view", "models");
    if (view === "cells" && statusFilter) params.set("status", statusFilter);
    if (view === "cells" && chemistryFilter) params.set("chemistry", chemistryFilter);
    if (view === "cells" && packFilter) params.set("pack", packFilter);
    if (target > 1) params.set("page", String(target));
    const query = params.toString();
    return `/batteries${query ? `?${query}` : ""}`;
  };

  return (
    <div className="grid gap-6">
      <PageHeader
        title="Battery lab"
        lede="Manufacturer models, individual cells, test conditions, trends, and baseline capacity retention."
        crumbs={[{ href: "/", label: "Laboratory" }, { label: "Cells" }]}
        actions={<Link href="/instruments" className="text-sm text-accent">Instruments</Link>}
      />
      <Notice notice={notice} error={error} />
      <TabLinks
        current={view}
        tabs={[
          { id: "cells", href: "/batteries", label: "Cells" },
          { id: "models", href: "/batteries?view=models", label: "Models" },
        ]}
      />

      {view === "cells" ? <section>
        <form action="/batteries" className="mb-3 grid gap-3 rounded-lg border border-line bg-panel p-3 md:grid-cols-4">
          <Field label="Status">
            <SelectInput name="status" defaultValue={statusFilter}>
              <option value="">Any</option>
              <option value="stored">Stored</option>
              <option value="in_service">In service</option>
              <option value="retired">Retired</option>
            </SelectInput>
          </Field>
          <Field label="Chemistry">
            <SelectInput name="chemistry" defaultValue={chemistryFilter}>
              <option value="">Any</option>
              {chemistries.map((chemistry) => <option key={chemistry.id} value={chemistry.name}>{chemistry.name}</option>)}
            </SelectInput>
          </Field>
          <Field label="Pack">
            <SelectInput name="pack" defaultValue={packFilter}>
              <option value="">Any</option>
              {packs.map((pack) => <option key={pack.id} value={pack.id}>{pack.name}</option>)}
            </SelectInput>
          </Field>
          <div className="flex items-end"><SubmitButton>Filter</SubmitButton></div>
        </form>
        <h2 className="mb-2 text-sm font-semibold">Cells</h2>
        {cells.length === 0 ? (
          <EmptyState>No battery cells recorded yet.</EmptyState>
        ) : (
          <form action="/batteries/compare" method="get">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-muted">Tick 2 or more cells, or open a pack, to compare measurements. Amber retention means the latest capacity test used different conditions from the baseline.</p>
              <div className="flex flex-wrap gap-2">
                {packs.map((pack) => {
                  const members = cells.filter((cell) => cell.packId === pack.id);
                  if (members.length < 2) return null;
                  return (
                    <Link key={pack.id} href={`/batteries/compare?ids=${members.map((cell) => cell.id).join(",")}`} className="rounded border border-line px-2 py-1 text-xs">
                      Compare {pack.name}
                    </Link>
                  );
                })}
                <button type="submit" className="rounded border border-line bg-panel px-3 py-1 text-xs font-medium text-ink hover:bg-paper">
                  Compare selected
                </button>
              </div>
            </div>
            <DataTable>
              <thead className="bg-paper text-left text-xs uppercase tracking-wide text-muted">
                <tr>
                  <th className="w-8 px-3 py-2">Cmp</th>
                  <th className="px-3 py-2">Code</th>
                  <th className="px-3 py-2">Model</th>
                  <th className="px-3 py-2">Pack / Status</th>
                  <th className="px-3 py-2">Latest V</th>
                  <th className="px-3 py-2">Latest IR</th>
                  <th className="px-3 py-2">Latest Cap.</th>
                  <th className="px-3 py-2">Retention</th>
                </tr>
              </thead>
              <tbody>
                {cellPage.rows.map((cell) => {
                  const a = cell.analytics;
                  return (
                    <tr key={cell.id} className="border-t border-line">
                      <td className="px-3 py-2">
                        <input type="checkbox" name="ids" value={cell.id} aria-label={`Compare ${cell.code}`} />
                      </td>
                      <td className="px-3 py-2 font-mono text-xs">
                        <div className="flex items-center gap-2">
                          <Thumb src={cell.photoUrl || lookupPackageThumb(batteryThumbs, cell.formFactor)} alt="" />
                          <div>
                            <Link href={withFrom(`/batteries/${cell.id}`, pageHref(cellPage.page))} className="text-accent underline">{cell.code}</Link>
                            <div className="text-muted">{cell.locationName ?? "—"}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-2">
                        <div>{cell.manufacturer} {cell.model}</div>
                        <div className="text-xs text-muted">{cell.chemistry || "—"} {cell.formFactor ? `· ${cell.formFactor}` : ""}</div>
                      </td>
                      <td className="px-3 py-2 text-xs">
                        <div>{cell.packGroup || "—"}</div>
                        <StatusBadge value={cell.status} />
                      </td>
                      <td className="px-3 py-2 font-mono text-xs">
                        {a.latestVoltage ? (
                          <>
                            <div>{a.latestVoltage.voltageV} V</div>
                            <div className="text-muted">{a.latestVoltage.testedAt.toISOString().slice(0, 10)}</div>
                          </>
                        ) : "—"}
                      </td>
                      <td className="px-3 py-2 font-mono text-xs">
                        {a.latestIr ? (
                          <>
                            <div>{a.latestIr.internalResistanceMohm} mΩ</div>
                            <div className="text-muted">{a.latestIr.testedAt.toISOString().slice(0, 10)}</div>
                          </>
                        ) : "—"}
                      </td>
                      <td className="px-3 py-2 font-mono text-xs">
                        {a.latestCapacity ? (
                          <>
                            <div>{a.latestCapacity.capacityMah} mAh</div>
                            <div className="text-muted">{a.latestCapacity.testedAt.toISOString().slice(0, 10)}</div>
                          </>
                        ) : "—"}
                      </td>
                      <td className="px-3 py-2 font-mono text-xs">
                        {a.retentionPct !== null ? (
                          <span className={!a.conditionsMatch ? "text-amber" : ""}>
                            {a.retentionPct}%{!a.conditionsMatch ? " *" : ""}
                          </span>
                        ) : "—"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </DataTable>
          </form>
        )}
        <Pager page={cellPage.page} totalPages={cellPage.totalPages} href={pageHref} />
      <ActionPanel label="Add a cell" title="Add a cell" wide>
      <form action={saveCellAction} className="grid gap-3 md:grid-cols-2">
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
        <Field label="Source / Supplier"><TextInput name="source" placeholder="NKON, salvaged, AliExpress..." /></Field>
        <Field label="Pack">
          <SelectInput name="packId" defaultValue="">
            <option value="">None</option>
            {packs.map((pack) => (
              <option key={pack.id} value={pack.id}>{pack.name}</option>
            ))}
          </SelectInput>
        </Field>
        <Field label="Or a new pack name"><TextInput name="newPackName" placeholder="BenchPack-3S1P" /></Field>
        <Field label="Notes"><TextInput name="notes" /></Field>
        <SubmitButton>Add cell</SubmitButton>
      </form>
      </ActionPanel>
      </section> : null}

      {view === "models" ? <section className="grid gap-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-sm font-semibold">Models</h2>
        </div>
        {modelPage.rows.map((model) => {
          const picture = batteryPackages.find((profile) => profile.name.toLowerCase() === model.formFactor.trim().toLowerCase())?.images[0];
          return (
          <div id={`model-${model.id}`} key={model.id} className="overflow-hidden rounded-lg border border-line bg-panel">
            <div className="flex gap-3 p-4">
              {picture ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={picture.url} alt="" className="h-16 w-16 border border-line bg-well object-contain" />
              ) : null}
              <div>
                <p className="font-medium">{model.manufacturer} {model.model}</p>
                <p className="font-mono text-xs text-muted">
                  {(() => {
                    const chemistry = chemistries.find((item) => item.name.toLowerCase() === model.chemistry.trim().toLowerCase());
                    return chemistry ? (
                      <Link href={withFrom(`/chemistries/${chemistry.id}`, pageHref(modelPage.page))} className="underline" title={chemistry.notes}>{chemistry.name}</Link>
                    ) : (model.chemistry || "chemistry unset");
                  })()}
                  {" · "}{model.formFactor || "form factor unset"} · {model.nominalVoltageV ?? "—"} V (max {model.maxChargeVoltageV ?? "—"} V) · {model.nominalCapacityMah ?? "—"} mAh · {model.lifecycle}
                </p>
                {model.notes ? <p className="mt-1 text-sm">{model.notes}</p> : null}
                <ul className="mt-2 flex flex-wrap gap-2">
                  {definitions.flatMap((definition) => {
                    const current = attributes.get(model.id)?.find((value) => value.definitionId === definition.id);
                    const text = definition.dataType === "number"
                      ? [current?.valueNumber, definition.unit].filter(Boolean).join(" ")
                      : definition.dataType === "boolean"
                        ? current?.valueBoolean === true ? "Yes" : current?.valueBoolean === false ? "No" : ""
                        : current?.valueText ?? "";
                    if (!text) return [];
                    return [(
                      <li key={definition.id} className={`px-2 py-1 text-xs ${specTone(definition).chip}`}>
                        <span className="opacity-70">{definition.label}</span> <span className="font-mono">{text}</span>
                      </li>
                    )];
                  })}
                </ul>
              </div>
            </div>
            <Expandable closedLabel="Edit" openLabel="Close editor" summary={<span className="text-sm font-medium">Edit this model</span>}>
            <div className="grid gap-3">
            <form action={saveModelAction} className="grid gap-3 md:grid-cols-4">
              <input type="hidden" name="id" value={model.id} />
              <input type="hidden" name="version" value={model.version} />
              <Field label="Manufacturer"><TextInput name="manufacturer" defaultValue={model.manufacturer} /></Field>
              <Field label="Model"><TextInput name="model" defaultValue={model.model} required /></Field>
              <div className="md:col-span-4"><ChemistrySuggest defaultValue={model.chemistry} chemistries={chemistryChoices} /></div>
              <div className="md:col-span-4"><PackageSuggest name="formFactor" defaultValue={model.formFactor} packages={packageChoices} label="Form factor" /></div>
              <ParameterField unit="V" label="voltage"><Field label="Nominal V"><TextInput name="nominalVoltageV" defaultValue={model.nominalVoltageV ?? ""} inputMode="decimal" className="font-mono" /></Field></ParameterField>
              <ParameterField unit="V" label="voltage"><Field label="Max charge V"><TextInput name="maxChargeVoltageV" defaultValue={model.maxChargeVoltageV ?? ""} inputMode="decimal" className="font-mono" /></Field></ParameterField>
              <ParameterField unit="V" label="voltage"><Field label="Cutoff V"><TextInput name="cutoffVoltageV" defaultValue={model.cutoffVoltageV ?? ""} inputMode="decimal" className="font-mono" /></Field></ParameterField>
              <ParameterField unit="mAh" label="capacity"><Field label="Nominal mAh"><TextInput name="nominalCapacityMah" defaultValue={model.nominalCapacityMah ?? ""} inputMode="decimal" className="font-mono" /></Field></ParameterField>
              <ParameterField unit="A" label="current"><Field label="Max charge A"><TextInput name="maxChargeCurrentA" defaultValue={model.maxChargeCurrentA ?? ""} inputMode="decimal" className="font-mono" /></Field></ParameterField>
              <ParameterField unit="A" label="current"><Field label="Max discharge A"><TextInput name="maxDischargeCurrentA" defaultValue={model.maxDischargeCurrentA ?? ""} inputMode="decimal" className="font-mono" /></Field></ParameterField>
              <Field label="Lifecycle">
                <SelectInput name="lifecycle" defaultValue={model.lifecycle}>
                  <option value="active">Active</option>
                  <option value="archived">Archived</option>
                </SelectInput>
              </Field>
              <Field label="Notes"><TextInput name="notes" defaultValue={model.notes} /></Field>
              <div className="md:col-span-4"><SubmitButton tone="quiet">Save model</SubmitButton></div>
            </form>

            {definitions.length > 0 ? (
              <form action={modelAttributesAction} className="grid gap-3 border-t border-line pt-3 md:grid-cols-4">
                <input type="hidden" name="id" value={model.id} />
                <input type="hidden" name="version" value={model.version} />
                {definitions.map((definition) => {
                  const current = attributes.get(model.id)?.find((value) => value.definitionId === definition.id);
                  const text = definition.dataType === "number" ? current?.valueNumber ?? "" : definition.dataType === "boolean" ? (current?.valueBoolean ? "true" : current?.valueBoolean === false ? "false" : "") : current?.valueText ?? "";
                  return (
                    <div key={definition.id} className={`rounded-sm px-2 py-1 ${specTone(definition).field}`}>
                    <Field label={`${definition.label}${definition.unit ? ` (${definition.unit})` : ""}`}>
                      {definition.dataType === "boolean" ? (
                        <SelectInput name={`attr_${definition.id}`} defaultValue={text}>
                          <option value="">Not set</option>
                          <option value="true">Yes</option>
                          <option value="false">No</option>
                        </SelectInput>
                      ) : (
                        <TextInput name={`attr_${definition.id}`} defaultValue={text} className="font-mono" />
                      )}
                    </Field>
                    </div>
                  );
                })}
                <div className="flex items-end"><SubmitButton tone="quiet">Save extra specs</SubmitButton></div>
              </form>
            ) : null}
            </div>
            </Expandable>
          </div>
          );
        })}

        <Pager page={modelPage.page} totalPages={modelPage.totalPages} href={pageHref} />
        <ActionPanel label="Add a model" title="Add a model" wide>
        <form action={saveModelAction} className="grid gap-3 md:grid-cols-2">
          <Field label="Manufacturer"><TextInput name="manufacturer" /></Field>
          <Field label="Model"><TextInput name="model" required /></Field>
          <div className="md:col-span-3"><ChemistrySuggest chemistries={chemistryChoices} /></div>
          <div className="md:col-span-3"><PackageSuggest name="formFactor" packages={packageChoices} label="Form factor" /></div>
          <ParameterField unit="V" label="voltage"><Field label="Nominal voltage"><TextInput name="nominalVoltageV" inputMode="decimal" suffix="V" /></Field></ParameterField>
          <ParameterField unit="V" label="voltage"><Field label="Max charging voltage"><TextInput name="maxChargeVoltageV" inputMode="decimal" suffix="V" /></Field></ParameterField>
          <ParameterField unit="V" label="voltage"><Field label="Cutoff voltage"><TextInput name="cutoffVoltageV" inputMode="decimal" suffix="V" /></Field></ParameterField>
          <ParameterField unit="mAh" label="capacity"><Field label="Nominal capacity"><TextInput name="nominalCapacityMah" inputMode="decimal" suffix="mAh" /></Field></ParameterField>
          <ParameterField unit="A" label="current"><Field label="Max charge current"><TextInput name="maxChargeCurrentA" inputMode="decimal" suffix="A" /></Field></ParameterField>
          <ParameterField unit="A" label="current"><Field label="Max discharge current"><TextInput name="maxDischargeCurrentA" inputMode="decimal" suffix="A" /></Field></ParameterField>
          <Field label="Notes"><TextArea name="notes" rows={2} /></Field>
          <input type="hidden" name="lifecycle" value="active" />
          <SubmitButton>Save model</SubmitButton>
        </form>
        </ActionPanel>
      </section> : null}
    </div>
  );
}
