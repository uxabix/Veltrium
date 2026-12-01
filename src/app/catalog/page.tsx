import Link from "next/link";
import { ClickRows, ComparePicker } from "@/components/interactions";
import { ResizableSearchSplit } from "@/components/resizable-search-split";
import { ParametricSearchAside } from "@/components/parametric-search-aside";
import { buttonClass } from "@/components/styles";
import { Thumb } from "@/components/thumb";
import { DataTable, EmptyState, Field, PageHeader, Pager, SelectInput, SortLink, StatusBadge, accentStyle } from "@/components/ui";
import { buildSortHref, sortAxis, sortToggle } from "@/lib/sort-url";
import { getDb } from "@/db/client";
import { withFrom } from "@/lib/paging";
import { specTone } from "@/lib/spec-color";
import { onHandByComponent } from "@/server/inventory";
import { componentPackageThumbs, listPackageProfiles } from "@/server/packages";
import { catalogRowsFromSearch, loadComponentSearchMeta } from "@/server/parametric-catalog";
import { parseFinderRequest } from "@/server/finder-export";
import { catalogFilterSchema } from "@/server/validators";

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
  const [meta, packages, result, totals] = await Promise.all([
    loadComponentSearchMeta(db),
    listPackageProfiles(db, "component"),
    catalogRowsFromSearch(db, searchParams, filters),
    onHandByComponent(db),
  ]);
  const { rows, total, page, totalPages, pageSize } = result;
  const packageThumbs = await componentPackageThumbs(db, rows.map((row) => row.id));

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
        />
        }
      >
        <div className="grid min-w-0 gap-3">
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-muted">
            <Link href="/catalog/attributes" className="text-accent">Manage specifications and categories</Link>
            <span>{total} {total === 1 ? "component" : "components"}</span>
          </div>
          {rows.length === 0 ? (
            <EmptyState action={<Link href="/catalog/new" className={buttonClass.primary}>Add component</Link>}>
              No components match this filter.
            </EmptyState>
          ) : (
            <ComparePicker action="/catalog/compare">
              <ClickRows>
                <DataTable>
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
                      <th className="px-3 py-2">Category</th>
                      <th className="px-3 py-2">Specifications</th>
                      <th className="px-3 py-2">
                        <SortLink
                          href={sortHref(sortToggle(currentSort, "stock_asc", "stock_desc", true))}
                          active={stockSort.active}
                          direction={stockSort.direction}
                        >
                          On hand
                        </SortLink>
                      </th>
                      <th className="px-3 py-2">State</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((row) => (
                      <tr key={row.id} data-href={withFrom(`/catalog/${row.id}`, pageHref(page))} className="cursor-pointer border-t border-line hover:bg-paper" style={accentStyle(row.accentColor)}>
                        <td className="px-3 py-2">
                          <input type="checkbox" name="ids" value={row.id} data-label={row.name} aria-label={`Compare ${row.name}`} />
                        </td>
                        <td className="px-3 py-2">
                          <div className="flex items-center gap-3">
                            <Thumb src={row.imageUrl || packageThumbs.get(row.id)} alt="" className="h-10 w-10" />
                            <div>
                              <Link href={withFrom(`/catalog/${row.id}`, pageHref(page))} className="font-medium hover:underline">{row.name}</Link>
                              <div className="font-mono text-xs text-muted">{row.manufacturerPartNumber || "—"} · {row.manufacturer || "No manufacturer"}</div>
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-2">{row.categoryName ?? "—"}</td>
                        <td className="px-3 py-2">
                          {row.specs.length === 0 ? <span className="text-xs text-muted">—</span> : (
                            <div className="flex flex-wrap gap-1">
                              {row.specs.slice(0, 3).map((spec) => (
                                <span key={spec.text} className={`rounded px-1.5 py-0.5 font-mono text-xs ${specTone(spec).chip}`}>{spec.text}</span>
                              ))}
                              {row.specs.length > 3 ? <span className="text-xs text-muted">+{row.specs.length - 3}</span> : null}
                            </div>
                          )}
                        </td>
                        <td className="px-3 py-2 font-mono text-xs tabular-nums">{totals.get(row.id) ?? "0"}</td>
                        <td className="px-3 py-2"><StatusBadge value={row.lifecycle} /></td>
                      </tr>
                    ))}
                  </tbody>
                </DataTable>
              </ClickRows>
            </ComparePicker>
          )}
          <Pager page={page} totalPages={totalPages} href={pageHref} />
        </div>
      </ResizableSearchSplit>
    </div>
  );
}