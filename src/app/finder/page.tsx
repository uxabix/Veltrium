import Link from "next/link";
import { Download, Filter } from "lucide-react";
import { getDb } from "@/db/client";
import { SavedSearches } from "@/components/saved-searches";
import { Disclosure, EmptyState, Field, PageHeader, Pager, ResizableDataTable, SelectInput, SortLink, TextInput } from "@/components/ui";
import { buttonClass } from "@/components/styles";
import { slicePage, withFrom } from "@/lib/paging";
import { paneControlLinks, panePageHref, panePageParam, readPaneCount, readPanePage } from "@/lib/result-panes";
import { ResultPanesShell } from "@/components/result-panes-shell";
import { specTone } from "@/lib/spec-color";
import { categoryPath } from "@/server/catalog";
import { findComponents } from "@/server/finder";
import { parseFinderRequest } from "@/lib/finder-request";
import { listChemistries } from "@/server/chemistries";
import { listPackageProfiles } from "@/server/packages";
import { FinderCriteria } from "@/components/finder-criteria";
import { SearchAsideGrid } from "@/components/search-aside-grid";
import { ResizableSearchSplit } from "@/components/resizable-search-split";
import { SearchPanelActions } from "@/components/search-panel-actions";
import { buildSortHref } from "@/lib/sort-url";
import { ComparePicker } from "@/components/interactions";
import { FinderColumnsPicker } from "@/components/finder-columns-picker";
import { TableColumnHeader } from "@/components/table-column-header";
import { finderColumnPickerKey, finderHideColumnHref, resolveFinderTableColumns } from "@/lib/finder-columns";
import { QuantityRangeFields } from "@/components/quantity-range";
import { SortField } from "@/components/sort-field";
import { Thumb } from "@/components/thumb";
import { PartImagesSearchField } from "@/components/part-images-search-field";
import { readShowPartImages } from "@/lib/part-list-images";
import { componentPackageThumbs } from "@/server/package-thumbs";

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
  const showPics = readShowPartImages(searchParams);
  const partIds = [...new Set(result.rows.filter((row) => row.kind === "part").map((row) => row.id))];
  const packageThumbs = showPics && partIds.length > 0 ? await componentPackageThumbs(db, partIds) : new Map<number, string>();

  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(searchParams)) {
    for (const item of readMany(value)) params.append(key, item);
  }
  const sortHref = (next: string) => buildSortHref("/finder", searchParams, next);
  const pageSize = 25;
  const paneCount = readPaneCount(searchParams);
  const paneControls = paneControlLinks("/finder", searchParams, paneCount);
  const paneSlices = Array.from({ length: paneCount }, (_, index) =>
    slicePage(result.rows, readPanePage(searchParams, index), pageSize),
  );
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
  const columnView = resolveFinderTableColumns(request, result);
  const { tableColumns, showManufacturer, showPartNumber, showType, showStock } = columnView;
  const columnPickerKey = finderColumnPickerKey(request, columnView);
  const visibleSpecIds = new Set(tableColumns.map((column) => column.id));
  const hideCol = (target: { kind: "show"; field: string } | { kind: "col"; id: number }) =>
    finderHideColumnHref("/finder", searchParams, request, result, target);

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
      <form action="/finder" className="grid min-w-0 gap-4 rounded-lg border border-line bg-panel p-4">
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
        <PartImagesSearchField defaultOn={showPics} />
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
            <FinderColumnsPicker
              remountKey={columnPickerKey}
              explicitColumns={request.explicitColumns}
              showManufacturer={showManufacturer}
              showPartNumber={showPartNumber}
              showType={showType}
              showStock={showStock}
              specColumns={result.columns}
              visibleSpecIds={visibleSpecIds}
            />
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
      {result.rows.length === 0 ? <EmptyState>Nothing matches these filters.</EmptyState> : (
        <ComparePicker
          scope="finder"
          action="/catalog/compare"
          routes={{
            part: "/catalog/compare",
            cell: "/batteries/compare",
            model: "/batteries/model-compare",
          }}
        >
        <ResultPanesShell
          path="/finder"
          tableId="finder-results"
          paneCount={paneCount}
          addHref={paneControls.addHref}
          collapseHref={paneControls.collapseHref}
          closeHrefs={paneControls.closeHrefs}
        >
          {paneSlices.map((pane, paneIndex) => (
            <div key={paneIndex} className="grid min-w-0 gap-2">
              <ResizableDataTable tableId="finder-results">
                <thead className="bg-paper text-left text-xs text-muted">
                  <tr>
                    <th className="w-8 px-3 py-2"><input type="checkbox" data-select-all="true" aria-label="Select page" /></th>
                    <th className="px-3 py-2" data-col-label="Part">
                      <SortLink href={sortHref(sort === "name_asc" ? "name_desc" : "name_asc")} active={sort === "name_asc" || sort === "name_desc"} direction={sort === "name_desc" ? "desc" : "asc"}>Part</SortLink>
                    </th>
                    {showManufacturer ? (
                      <th className="px-3 py-2">
                        <TableColumnHeader label="Manufacturer" hideHref={hideCol({ kind: "show", field: "manufacturer" })}>
                          <SortLink href={sortHref("manufacturer")} active={sort === "manufacturer"}>Manufacturer</SortLink>
                        </TableColumnHeader>
                      </th>
                    ) : null}
                    {showPartNumber ? (
                      <th className="px-3 py-2">
                        <TableColumnHeader label="MPN" hideHref={hideCol({ kind: "show", field: "mpn" })}>MPN</TableColumnHeader>
                      </th>
                    ) : null}
                    {showType ? (
                      <th className="px-3 py-2">
                        <TableColumnHeader label="Type" hideHref={hideCol({ kind: "show", field: "type" })}>Type</TableColumnHeader>
                      </th>
                    ) : null}
                    {showStock ? (
                      <th className="px-3 py-2">
                        <TableColumnHeader label="On hand" hideHref={hideCol({ kind: "show", field: "stock" })}>
                          <SortLink href={sortHref("stock_desc")} active={sort === "stock_desc"} direction="desc">On hand</SortLink>
                        </TableColumnHeader>
                      </th>
                    ) : null}
                    {tableColumns.map((column) => {
                      const title = `${column.label}${column.unit ? ` (${column.unit})` : ""}`;
                      return (
                        <th key={column.id} className="px-3 py-2">
                          <TableColumnHeader label={title} hideHref={hideCol({ kind: "col", id: column.id })}>
                            {column.dataType === "number" ? (
                              <SortLink
                                href={sortHref(sort === `spec_${column.id}_desc` ? `spec_${column.id}_asc` : `spec_${column.id}_desc`)}
                                active={sort === `spec_${column.id}_desc` || sort === `spec_${column.id}_asc`}
                                direction={sort === `spec_${column.id}_asc` ? "asc" : "desc"}
                              >
                                {title}
                              </SortLink>
                            ) : (
                              <span>{title}</span>
                            )}
                          </TableColumnHeader>
                        </th>
                      );
                    })}
                  </tr>
                </thead>
                <tbody>
                  {pane.rows.map((row) => (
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
                      <td className="px-3 py-2 font-medium" data-entity-part-cell>
                        {showPics ? (
                          <div className="flex items-center gap-3">
                            <Thumb
                              src={
                                row.kind === "part"
                                  ? row.imageUrl || packageThumbs.get(row.id)
                                  : row.imageUrl
                              }
                              alt=""
                              className="h-10 w-10 shrink-0"
                            />
                            <Link href={withFrom(row.href, panePageHref("/finder", searchParams, paneIndex, pane.page))} className="min-w-0 text-accent">
                              {row.name}
                            </Link>
                          </div>
                        ) : (
                          <Link href={withFrom(row.href, panePageHref("/finder", searchParams, paneIndex, pane.page))} className="text-accent">
                            {row.name}
                          </Link>
                        )}
                      </td>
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
              </ResizableDataTable>
              <Pager
                page={pane.page}
                totalPages={pane.totalPages}
                param={panePageParam(paneIndex)}
                href={(target) => panePageHref("/finder", searchParams, paneIndex, target)}
              />
            </div>
          ))}
        </ResultPanesShell>
        </ComparePicker>
      )}
      </div>
      </ResizableSearchSplit>
    </div>
  );
}
