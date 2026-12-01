import Link from "next/link";
import { Download, Filter } from "lucide-react";
import { getDb } from "@/db/client";
import { SavedSearches } from "@/components/saved-searches";
import { Disclosure, DataTable, EmptyState, Field, PageHeader, Pager, SelectInput, SortLink, TextInput } from "@/components/ui";
import { buttonClass } from "@/components/styles";
import { withFrom } from "@/lib/paging";
import { specTone } from "@/lib/spec-color";
import { categoryPath } from "@/server/catalog";
import { findComponents } from "@/server/finder";
import { parseFinderRequest } from "@/server/finder-export";
import { listChemistries } from "@/server/chemistries";
import { listPackageProfiles } from "@/server/packages";
import { FinderCriteria } from "@/components/finder-criteria";
import { ResizableSearchSplit } from "@/components/resizable-search-split";
import { SearchPanelActions } from "@/components/search-panel-actions";
import { buildSortHref } from "@/lib/sort-url";
import { ComparePicker } from "@/components/interactions";
import { QuantityRangeFields } from "@/components/quantity-range";
import { SortField } from "@/components/sort-field";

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
  const sortHref = (next: string) => buildSortHref("/finder", searchParams, next);
  const pageSize = 25;
  const requestedPage = Math.max(1, Number(readOne(searchParams.page)) || 1);
  const totalPages = Math.max(1, Math.ceil(result.rows.length / pageSize));
  const page = Math.min(requestedPage, totalPages);
  const visibleRows = result.rows.slice((page - 1) * pageSize, page * pageSize);
  const exportBase = new URLSearchParams(params);
  exportBase.delete("page");
  exportBase.delete("format");
  exportBase.delete("scope");
  const exportHref = (format: string, scope: string) => {
    const copy = new URLSearchParams(exportBase);
    copy.set("format", format);
    copy.set("scope", scope);
    return `/finder/export?${copy.toString()}`;
  };
  const pageHref = (target: number) => {
    const copy = new URLSearchParams(params);
    copy.set("page", String(target));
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
        crumbs={[{ href: "/", label: "Laboratory" }, { label: "Finder" }]}
      />
      <ResizableSearchSplit
        sidebar={
      <div className="grid gap-3">
      <form action="/finder" className="grid gap-4 rounded-lg border border-line bg-panel p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="flex items-center gap-2 text-sm font-medium"><Filter className="h-4 w-4" /> Criteria</p>
          <SearchPanelActions clearHref="/finder" />
        </div>
        <div className="grid gap-3">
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
          <QuantityRangeFields min={readOne(searchParams.qtyMin)} max={readOne(searchParams.qtyMax)} minLabel="On hand from" maxLabel="On hand to" />
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="archived" value="1" defaultChecked={readOne(searchParams.archived) === "1"} />
          Include archived
        </label>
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
        <SortField mode="finder" value={sort} />
        {result.columns.length > 0 ? (
          <Disclosure title="Columns" defaultOpen>
            <fieldset>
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
          </Disclosure>
        ) : null}
        <SearchPanelActions clearHref="/finder" />
      </form>
      <SavedSearches query={exportBase.toString()} />
      </div>
        }
      >
      <div className="grid min-w-0 gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted">{result.rows.length === 1 ? "1 result" : `${result.rows.length} results`}</p>
        <div className="flex flex-wrap gap-2">
          <a href={exportHref("csv", "results")} className={buttonClass.quiet}><Download className="h-4 w-4" /> CSV</a>
          <a href={exportHref("json", "results")} className={buttonClass.quiet}><Download className="h-4 w-4" /> JSON</a>
          <a href={exportHref("pdf", "conditions")} className={buttonClass.quiet}><Download className="h-4 w-4" /> PDF + conditions</a>
        </div>
      </div>
      {visibleRows.length === 0 ? <EmptyState>Nothing matches these filters.</EmptyState> : (
        <ComparePicker
          action="/catalog/compare"
          routes={{
            part: "/catalog/compare",
            cell: "/batteries/compare",
            model: "/batteries/model-compare",
          }}
        >
        <DataTable>
          <thead className="bg-paper text-left text-xs text-muted">
            <tr>
              <th className="w-8 px-3 py-2"><input type="checkbox" data-select-all="true" aria-label="Select page" /></th>
              <th className="px-3 py-2"><SortLink href={sortHref(sort === "name_asc" ? "name_desc" : "name_asc")} active={sort === "name_asc" || sort === "name_desc"} direction={sort === "name_desc" ? "desc" : "asc"}>Part</SortLink></th>
              {showManufacturer ? <th className="px-3 py-2"><SortLink href={sortHref("manufacturer")} active={sort === "manufacturer"}>Manufacturer</SortLink></th> : null}
              {showPartNumber ? <th className="px-3 py-2">MPN</th> : null}
              {showType ? <th className="px-3 py-2">Type</th> : null}
              {showStock ? <th className="px-3 py-2"><SortLink href={sortHref("stock_desc")} active={sort === "stock_desc"} direction="desc">On hand</SortLink></th> : null}
              {tableColumns.map((column) => (
                <th key={column.id} className="px-3 py-2">
                  {column.dataType === "number" ? (
                    <SortLink
                      href={sortHref(sort === `spec_${column.id}_desc` ? `spec_${column.id}_asc` : `spec_${column.id}_desc`)}
                      active={sort === `spec_${column.id}_desc` || sort === `spec_${column.id}_asc`}
                      direction={sort === `spec_${column.id}_asc` ? "asc" : "desc"}
                    >
                      {column.label}{column.unit ? ` (${column.unit})` : ""}
                    </SortLink>
                  ) : (
                    <span>{column.label}{column.unit ? ` (${column.unit})` : ""}</span>
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visibleRows.map((row) => (
              <tr key={`${row.kind}-${row.id}`} className="border-t border-line align-top">
                <td className="px-3 py-2">
                  <input
                    type="checkbox"
                    name="ids"
                    value={row.id}
                    data-compare-kind={row.kind}
                    data-label={row.name}
                    aria-label={`Compare ${row.name}`}
                  />
                </td>
                <td className="px-3 py-2 font-medium"><Link href={withFrom(row.href, pageHref(page))} className="text-accent">{row.name}</Link></td>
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
        </ComparePicker>
      )}
      <Pager page={page} totalPages={totalPages} href={pageHref} />
      </div>
      </ResizableSearchSplit>
    </div>
  );
}
