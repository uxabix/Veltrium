import Link from "next/link";
import { getDb } from "@/db/client";
import { DataTable, EmptyState, Field, PageHeader, SelectInput, TextInput } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { specTone } from "@/lib/spec-color";
import { categoryPath } from "@/server/catalog";
import { BATTERY_FIELDS } from "@/lib/battery-fields";
import { findComponents } from "@/server/finder";
import { parseFinderRequest } from "@/server/finder-export";
import { listChemistries } from "@/server/chemistries";
import { listPackageProfiles } from "@/server/packages";
import { FinderCriteria } from "@/components/finder-criteria";

export const dynamic = "force-dynamic";

function readOne(value: string | string[] | undefined) {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

function readMany(value: string | string[] | undefined) {
  if (!value) return [];
  return Array.isArray(value) ? value : [value];
}

export default async function FinderPage({
  searchParams,
}: {
  searchParams: Record<string, string | string[] | undefined>;
}) {
  const request = parseFinderRequest(searchParams);
  const categoryIds = request.query.categoryIds;
  const constraints = request.query.constraints;
  const sort = request.query.sort;
  const stock = request.query.stock;
  const db = await getDb();
  const [result, packageProfiles, batteryPackageProfiles, chemistries] = await Promise.all([
    findComponents(db, request.query),
    listPackageProfiles(db, "component"),
    listPackageProfiles(db, "battery"),
    listChemistries(db),
  ]);

  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(searchParams)) {
    for (const item of readMany(value)) params.append(key, item);
  }
  const sortHref = (next: string) => {
    const copy = new URLSearchParams(params);
    copy.set("sort", next);
    return `/finder?${copy.toString()}`;
  };
  const explicitColumns = request.explicitColumns;
  const chosenColumns = new Set(request.chosenColumnIds);
  const chosenFields = request.chosenFields;
  const tableColumns = explicitColumns
    ? result.columns.filter((column) => chosenColumns.has(column.id))
    : result.columns;
  const showManufacturer = explicitColumns ? chosenFields.has("manufacturer") : result.rows.some((row) => row.manufacturer);
  const showPartNumber = explicitColumns ? chosenFields.has("mpn") : result.rows.some((row) => row.manufacturerPartNumber);
  const showType = explicitColumns ? chosenFields.has("type") : true;
  const showStock = explicitColumns ? chosenFields.has("stock") : true;

  return (
    <div className="grid gap-5">
      <PageHeader
        title="Parametric search"
        lede="Tick one or more types. Their ratings appear at once: set a minimum, a maximum, or both. Tick the footprints a part is allowed to use."
      />
      <form action="/finder" className="grid gap-4 border border-line bg-panel p-4">
        <div className="grid gap-3 md:grid-cols-3">
          <Field label="Text">
            <TextInput name="q" defaultValue={readOne(searchParams.q)} placeholder="Name, MPN, description" />
          </Field>
          <Field label="Manufacturer">
            <TextInput name="manufacturer" defaultValue={readOne(searchParams.manufacturer)} placeholder="Contains…" />
          </Field>
          <Field label="Stock">
            <SelectInput name="stock" defaultValue={stock}>
              <option value="any">Any</option>
              <option value="in">In stock</option>
              <option value="out">Not in stock</option>
            </SelectInput>
          </Field>
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <Field label="Sort">
            <SelectInput name="sort" defaultValue={sort}>
              <option value="name_asc">Name (A–Z)</option>
              <option value="name_desc">Name (Z–A)</option>
              <option value="manufacturer">Manufacturer (A–Z)</option>
              <option value="newest">Newest first</option>
              <option value="stock_desc">Most on hand</option>
              {result.definitions.filter((definition) => definition.dataType === "number").map((definition) => (
                <option key={definition.id} value={`spec_${definition.id}_desc`}>
                  {definition.label}{definition.unit ? ` (${definition.unit})` : ""}, highest first
                </option>
              ))}
              {[...BATTERY_FIELDS, ...result.batteryDefinitions].filter((definition) => definition.dataType === "number").map((definition) => (
                <option key={`bat-${definition.id}`} value={`spec_${definition.id}_desc`}>
                  {definition.label}{definition.unit ? ` (${definition.unit})` : ""}, highest first
                </option>
              ))}
              {result.definitions.filter((definition) => definition.dataType === "number").map((definition) => (
                <option key={`${definition.id}-asc`} value={`spec_${definition.id}_asc`}>
                  {definition.label}{definition.unit ? ` (${definition.unit})` : ""}, lowest first
                </option>
              ))}
            </SelectInput>
          </Field>
          <label className="flex items-center gap-2 pb-2 text-sm">
            <input type="checkbox" name="archived" value="1" defaultChecked={readOne(searchParams.archived) === "1"} />
            Include archived
          </label>
        </div>
        <FinderCriteria
          categories={result.categories.map((category) => ({
            id: category.id,
            parentId: category.parentId,
            path: categoryPath(result.categories, category.id),
          }))}
          definitions={result.allDefinitions.map((definition) => ({
            id: definition.id,
            code: definition.code,
            label: definition.label,
            unit: definition.unit,
            dataType: definition.dataType,
            categoryId: definition.categoryId,
            options: definition.options.map((option) => ({ id: option.id, value: option.value })),
          }))}
          packages={packageProfiles.map((profile) => profile.name)}
          batteryDefinitions={result.batteryDefinitions.map((definition) => ({
            id: definition.id,
            code: definition.code,
            label: definition.label,
            unit: definition.unit,
            dataType: definition.dataType,
            categoryId: definition.categoryId,
            options: definition.options.map((option) => ({ id: option.id, value: option.value })),
          }))}
          batteryPackages={batteryPackageProfiles.map((profile) => profile.name)}
          chemistries={chemistries.map((chemistry) => chemistry.name)}
          initialBatteryModels={request.query.includeBatteryModels}
          initialBatteryCells={request.query.includeBatteryCells}
          initialTypeIds={categoryIds}
          initialPackages={request.query.packageNames}
          initialChemistries={request.query.chemistryNames}
          constraints={constraints}
        />
        {result.columns.length > 0 ? (
          <fieldset className="border-t border-line pt-3">
            <legend className="mb-2 text-xs font-medium uppercase tracking-wide text-muted">Columns in the table</legend>
            <input type="hidden" name="cols" value="1" />
            <div className="grid gap-1 sm:grid-cols-2 xl:grid-cols-3">
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" name="show" value="manufacturer" defaultChecked={showManufacturer} />
                Manufacturer
              </label>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" name="show" value="mpn" defaultChecked={showPartNumber} />
                Manufacturer part number
              </label>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" name="show" value="type" defaultChecked={showType} />
                Type
              </label>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" name="show" value="stock" defaultChecked={showStock} />
                On hand
              </label>
              {result.columns.map((column) => (
                <label key={column.id} className="flex items-center gap-2 text-sm">
                  <input type="checkbox" name="col" value={column.id} defaultChecked={tableColumns.some((item) => item.id === column.id)} />
                  {column.label}{column.unit ? ` (${column.unit})` : ""}
                </label>
              ))}
            </div>
          </fieldset>
        ) : null}
        <div className="flex flex-wrap items-center gap-3">
          <SubmitButton>Search</SubmitButton>
          <Link href="/finder" className="text-sm text-accent underline">Clear</Link>
        </div>
      </form>

      <p className="text-sm text-muted">{result.rows.length === 1 ? "1 result" : `${result.rows.length} results`}</p>
      <form action="/finder/export" method="get" className="flex flex-wrap items-end gap-3 border border-line bg-panel p-3">
        {Object.entries(searchParams).flatMap(([key, value]) => readMany(value).filter((item) => key !== "format" && key !== "scope").map((item) => (
          <input key={`${key}-${item}`} type="hidden" name={key} value={item} />
        )))}
        <Field label="Export">
          <SelectInput name="format" defaultValue="csv">
            <option value="csv">CSV</option>
            <option value="json">JSON</option>
            <option value="pdf">PDF</option>
          </SelectInput>
        </Field>
        <Field label="Include">
          <SelectInput name="scope" defaultValue="results">
            <option value="results">Results only</option>
            <option value="conditions">Results and search conditions</option>
          </SelectInput>
        </Field>
        <SubmitButton>Download</SubmitButton>
      </form>
      {result.rows.length === 0 ? <EmptyState>Nothing matches these filters.</EmptyState> : (
        <DataTable>
          <thead className="bg-paper text-left text-xs uppercase tracking-wide text-muted">
            <tr>
              <th className="px-3 py-2"><Link href={sortHref(sort === "name_asc" ? "name_desc" : "name_asc")}>Part</Link></th>
              {showManufacturer ? <th className="px-3 py-2"><Link href={sortHref("manufacturer")}>Manufacturer</Link></th> : null}
              {showPartNumber ? <th className="px-3 py-2">MPN</th> : null}
              {showType ? <th className="px-3 py-2">Type</th> : null}
              {showStock ? <th className="px-3 py-2"><Link href={sortHref("stock_desc")}>On hand</Link></th> : null}
              {tableColumns.map((column) => (
                <th key={column.id} className="px-3 py-2">
                  {column.dataType === "number" ? (
                    <Link href={sortHref(sort === `spec_${column.id}_desc` ? `spec_${column.id}_asc` : `spec_${column.id}_desc`)}>
                      {column.label}{column.unit ? ` (${column.unit})` : ""}
                    </Link>
                  ) : (
                    <span>{column.label}{column.unit ? ` (${column.unit})` : ""}</span>
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {result.rows.map((row) => (
              <tr key={`${row.kind}-${row.id}`} className="border-t border-line align-top">
                <td className="px-3 py-2 font-medium"><Link href={row.href} className="text-accent underline">{row.name}</Link></td>
                {showManufacturer ? <td className="px-3 py-2">{row.manufacturer}</td> : null}
                {showPartNumber ? <td className="px-3 py-2 font-mono text-xs">{row.manufacturerPartNumber}</td> : null}
                {showType ? <td className="px-3 py-2 text-xs">{row.category}</td> : null}
                {showStock ? <td className="px-3 py-2 font-mono text-xs">{row.onHand}</td> : null}
                {tableColumns.map((column) => (
                  <td key={column.id} className={`px-3 py-2 font-mono text-xs ${row.specs[column.id] ? specTone({ unit: column.unit, label: column.label, code: "" }).chip : ""}`}>
                    {row.specs[column.id] ?? ""}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </DataTable>
      )}
    </div>
  );
}
