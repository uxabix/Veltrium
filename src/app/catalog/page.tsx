import Link from "next/link";
import { ClickRows, ComparePicker } from "@/components/interactions";
import { ResizableSearchSplit } from "@/components/resizable-search-split";
import { ParametricSearchAside } from "@/components/parametric-search-aside";
import { buttonClass } from "@/components/styles";
import { Thumb } from "@/components/thumb";
import { Disclosure, EmptyState, Field, PageHeader, Pager, ResizableDataTable, SelectInput, SortLink, StatusBadge, accentStyle } from "@/components/ui";
import { buildSortHref, sortAxis, sortToggle } from "@/lib/sort-url";
import { getDb } from "@/db/client";
import { withFrom } from "@/lib/paging";
import { paneControlLinks, panePageHref, panePageParam, readPaneCount, readPanePage } from "@/lib/result-panes";
import { ResultPanesShell } from "@/components/result-panes-shell";
import { specTone } from "@/lib/spec-color";
import { onHandByComponent } from "@/server/inventory";
import { componentPackageThumbs, listPackageProfiles } from "@/server/packages";
import { catalogRowsFromSearch, loadComponentSearchMeta } from "@/server/parametric-catalog";
import { parseFinderRequest } from "@/lib/finder-request";
import { catalogFilterSchema } from "@/server/validators";
import { TableColumnHeader } from "@/components/table-column-header";
import { TableColumnsPicker } from "@/components/table-columns-picker";
import {
  CATALOG_TABLE_COLUMNS,
  hideTableColumnHref,
  isTableColumnVisible,
  resolveTableColumnVisibility,
  tableColumnPickerKey,
} from "@/lib/table-column-visibility";
import { readShowPartImages } from "@/lib/part-list-images";

export const dynamic = "force-dynamic";

function appendParams(base: URLSearchParams, searchParams: Record<string, string | string[] | undefined>) {
  for (const [key, value] of Object.entries(searchParams)) {
    if (key === "page") continue;
    const items = Array.isArray(value) ? value : value !== undefined ? [value] : [];
    for (const item of items) base.append(key, item);
  }
}

export default async function CatalogPage({
  searchParams,
}: {
  searchParams: Record<string, string | string[] | undefined>;
}) {
  const read = (key: string) => {
    const value = searchParams[key];
    return Array.isArray(value) ? value[0] : value;
  };
  const filters = catalogFilterSchema.parse({
    q: read("q") ?? "",
    sort: read("sort") || undefined,
    page: read("page") || undefined,
    pageSize: read("pageSize") || undefined,
    includeArchived: read("archived") === "1",
  });
  const db = await getDb();
  const finderRequest = parseFinderRequest(searchParams);
  const paneCount = readPaneCount(searchParams);
  const paneControls = paneControlLinks("/catalog", searchParams, paneCount);
  const [meta, packages, totals, ...paneResults] = await Promise.all([
    loadComponentSearchMeta(db),
    listPackageProfiles(db, "component"),
    onHandByComponent(db),
  ...Array.from({ length: paneCount }, (_, index) =>
      catalogRowsFromSearch(db, searchParams, { ...filters, page: readPanePage(searchParams, index) }),
    ),
  ]);
  const result = paneResults[0]!;
  const { total, pageSize } = result;
  const showPics = readShowPartImages(searchParams);
  const thumbIds = [...new Set(paneResults.flatMap((pane) => pane.rows.map((row) => row.id)))];
  const packageThumbs = showPics && thumbIds.length > 0 ? await componentPackageThumbs(db, thumbIds) : new Map<number, string>();

  const pageHref = (targetPage: number, size = pageSize) => {
    const params = new URLSearchParams();
    appendParams(params, searchParams);
    if (size !== 25) params.set("pageSize", String(size));
    params.set("page", String(targetPage));
    return `/catalog?${params.toString()}`;
  };

  const currentSort = filters.sort;
  const sortHref = (next: string) => buildSortHref("/catalog", searchParams, next);
  const nameSort = sortAxis(currentSort, "name_asc", "name_desc");
  const stockSort = sortAxis(currentSort, "stock_asc", "stock_desc");
  const catalogColumnView = resolveTableColumnVisibility(searchParams, CATALOG_TABLE_COLUMNS);
  const hideCol = (key: string) => hideTableColumnHref("/catalog", searchParams, CATALOG_TABLE_COLUMNS, key);
  const showCategory = isTableColumnVisible(catalogColumnView.visible, "category");
  const showSpecs = isTableColumnVisible(catalogColumnView.visible, "specs");
  const showStock = isTableColumnVisible(catalogColumnView.visible, "stock");
  const showLifecycle = isTableColumnVisible(catalogColumnView.visible, "lifecycle");

  const mapDefinition = (definition: (typeof meta.definitions)[number]) => ({
    id: definition.id,
    code: definition.code,
    label: definition.label,
    unit: definition.unit,
    dataType: definition.dataType,
    categoryId: definition.categoryId,
    options: definition.options.map((option) => ({ id: option.id, value: option.value })),
  });

  return (
    <div className="grid gap-5">
      <PageHeader
        title="Component catalog"
        lede="Component models in your lab. Use the panel to narrow by type, footprint, ratings, and quantity on hand. For cross-domain search, use Finder."
        crumbs={[{ href: "/", label: "Laboratory" }, { label: "Catalog" }]}
        actions={
          <>
            <Link href="/finder" className={buttonClass.quiet}>Universal Finder</Link>
            <Link href="/catalog/new" className={buttonClass.primary}>Add component</Link>
          </>
        }
      />
      <ResizableSearchSplit
        sidebar={
        <ParametricSearchAside
          action="/catalog"
          clearHref="/catalog"
          scope="components"
          searchParams={searchParams}
          categories={meta.categories}
          definitions={meta.definitions.map(mapDefinition)}
          batteryDefinitions={meta.batteryDefinitions.map(mapDefinition)}
          packages={packages.map((profile) => profile.name)}
          batteryPackages={[]}
          chemistries={[]}
          categoryIds={finderRequest.query.categoryIds}
          constraints={finderRequest.query.constraints}
          includeBatteryModels={false}
          includeBatteryCells={false}
          sortMode="components"
          extra={
            <>
              <Field label="Page size">
                <SelectInput name="pageSize" defaultValue={String(pageSize)}>
                  <option value="25">25</option>
                  <option value="50">50</option>
                  <option value="100">100</option>
                </SelectInput>
              </Field>
            </>
          }
        >
          <Disclosure title="Columns" defaultOpen={catalogColumnView.explicit}>
            <TableColumnsPicker
              remountKey={tableColumnPickerKey(catalogColumnView.explicit, catalogColumnView.visible)}
              columns={CATALOG_TABLE_COLUMNS}
              visible={catalogColumnView.visible}
              explicit={catalogColumnView.explicit}
            />
          </Disclosure>
        </ParametricSearchAside>
        }
      >
        <div className="grid min-w-0 gap-3">
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-muted">
            <Link href="/catalog/attributes" className="text-accent">Manage specifications and categories</Link>
            <span>{total} {total === 1 ? "component" : "components"}</span>
          </div>
          {total === 0 ? (
            <EmptyState action={<Link href="/catalog/new" className={buttonClass.primary}>Add component</Link>}>
              No components match this filter.
            </EmptyState>
          ) : (
            <ComparePicker action="/catalog/compare">
              <ResultPanesShell
                path="/catalog"
                tableId="catalog-results"
                paneCount={paneCount}
                addHref={paneControls.addHref}
                collapseHref={paneControls.collapseHref}
                closeHrefs={paneControls.closeHrefs}
              >
                {paneResults.map((pane, paneIndex) => (
                  <div key={paneIndex} className="grid min-w-0 gap-2">
                    <ClickRows>
                      <ResizableDataTable tableId="catalog-results">
                        <thead className="bg-paper text-left text-xs text-muted">
                          <tr>
                            <th className="w-8 px-3 py-2"><input type="checkbox" data-select-all="true" aria-label="Select page" /></th>
                            <th className="px-3 py-2">
                              <SortLink
                                href={sortHref(sortToggle(currentSort, "name_asc", "name_desc"))}
                                active={nameSort.active}
                                direction={nameSort.direction}
                              >
                                Part
                              </SortLink>
                            </th>
                            {showCategory ? (
                              <th className="px-3 py-2">
                                <TableColumnHeader label="Category" hideHref={hideCol("category")}>Category</TableColumnHeader>
                              </th>
                            ) : null}
                            {showSpecs ? (
                              <th className="px-3 py-2">
                                <TableColumnHeader label="Specifications" hideHref={hideCol("specs")}>Specifications</TableColumnHeader>
                              </th>
                            ) : null}
                            {showStock ? (
                              <th className="px-3 py-2">
                                <TableColumnHeader label="On hand" hideHref={hideCol("stock")}>
                                  <SortLink
                                    href={sortHref(sortToggle(currentSort, "stock_asc", "stock_desc", true))}
                                    active={stockSort.active}
                                    direction={stockSort.direction}
                                  >
                                    On hand
                                  </SortLink>
                                </TableColumnHeader>
                              </th>
                            ) : null}
                            {showLifecycle ? (
                              <th className="px-3 py-2">
                                <TableColumnHeader label="State" hideHref={hideCol("lifecycle")}>State</TableColumnHeader>
                              </th>
                            ) : null}
                          </tr>
                        </thead>
                        <tbody>
                          {pane.rows.map((row) => (
                            <tr
                              key={row.id}
                              data-href={withFrom(`/catalog/${row.id}`, panePageHref("/catalog", searchParams, paneIndex, pane.page))}
                              className="cursor-pointer border-t border-line hover:bg-paper"
                              style={accentStyle(row.accentColor)}
                            >
                              <td className="px-3 py-2">
                                <input type="checkbox" name="ids" value={row.id} data-label={row.name} aria-label={`Compare ${row.name}`} />
                              </td>
                              <td className="px-3 py-2" data-entity-part-cell>
                                <div className="flex items-center gap-3">
                                  {showPics ? (
                                    <Thumb src={row.imageUrl || packageThumbs.get(row.id)} alt="" className="h-10 w-10 shrink-0" />
                                  ) : null}
                                  <div className="min-w-0">
                                    <Link
                                      href={withFrom(`/catalog/${row.id}`, panePageHref("/catalog", searchParams, paneIndex, pane.page))}
                                      className="font-medium hover:underline"
                                    >
                                      {row.name}
                                    </Link>
                                    <div className="font-mono text-xs text-muted">{row.manufacturerPartNumber || "—"} · {row.manufacturer || "No manufacturer"}</div>
                                  </div>
                                </div>
                              </td>
                              {showCategory ? <td className="px-3 py-2">{row.categoryName ?? "—"}</td> : null}
                              {showSpecs ? (
                                <td
                                  className="px-3 py-2"
                                  data-full={row.specs.length ? row.specs.map((spec) => spec.text).join("; ") : undefined}
                                >
                                  {row.specs.length === 0 ? <span className="text-xs text-muted">—</span> : (
                                    <div className="flex flex-wrap gap-1">
                                      {row.specs.slice(0, 3).map((spec) => (
                                        <span key={spec.text} className={`rounded px-1.5 py-0.5 font-mono text-xs ${specTone(spec).chip}`}>{spec.text}</span>
                                      ))}
                                      {row.specs.length > 3 ? <span className="text-xs text-muted">+{row.specs.length - 3}</span> : null}
                                    </div>
                                  )}
                                </td>
                              ) : null}
                              {showStock ? (
                                <td className="px-3 py-2 font-mono text-xs tabular-nums">{totals.get(row.id) ?? "0"}</td>
                              ) : null}
                              {showLifecycle ? (
                                <td className="px-3 py-2"><StatusBadge value={row.lifecycle} /></td>
                              ) : null}
                            </tr>
                          ))}
                        </tbody>
                      </ResizableDataTable>
                    </ClickRows>
                    <Pager
                      page={pane.page}
                      totalPages={pane.totalPages}
                      param={panePageParam(paneIndex)}
                      href={(target) => panePageHref("/catalog", searchParams, paneIndex, target)}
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