import type { ReactNode } from "react";
import Link from "next/link";
import { getDb } from "@/db/client";
import { ActionPanel, ConfirmButton } from "@/components/overlays";
import { MovementForm } from "@/components/movement-form";
import { PartPicker } from "@/components/part-picker";
import { buttonClass } from "@/components/styles";
import { Thumb } from "@/components/thumb";
import { ParametricSearchAside } from "@/components/parametric-search-aside";
import { ComparePicker } from "@/components/interactions";
import { ResizableSearchSplit } from "@/components/resizable-search-split";
import { DataTable, Disclosure, EmptyState, Field, FilterChips, PageHeader, Pager, ResizableDataTable, SelectInput, SortLink, StatusBadge, TabLinks, TextInput, accentStyle, levelClass } from "@/components/ui";
import { buildSortHref, sortAxis, sortToggle } from "@/lib/sort-url";
import { applyParametricScope, hasParametricParams } from "@/lib/parametric-search";
import { sortStockRows } from "@/lib/sort-stock";
import { findComponents } from "@/server/finder";
import { parseFinderRequest } from "@/lib/finder-request";
import { loadComponentSearchMeta } from "@/server/parametric-catalog";
import { readPage, slicePage, withFrom } from "@/lib/paging";
import { paneControlLinks, panePageHref, panePageParam, readPaneCount, readPanePage } from "@/lib/result-panes";
import { ResultPanesShell } from "@/components/result-panes-shell";
import { SubmitButton } from "@/components/submit-button";
import { formatWhen } from "@/lib/format";
import { searchComponents } from "@/server/catalog";
import { listLocations, listMovements, listPhysicalItems, listStock, locationPath, onHandByComponent } from "@/server/inventory";
import { listPackageProfiles } from "@/server/package-profiles-read";
import { componentPackageThumbs } from "@/server/package-thumbs";
import {
  createLocationAction,
  deleteLocationAction,
  minimumAction,
  physicalItemAction,
  updateLocationAction,
} from "./actions";
import { TableColumnHeader } from "@/components/table-column-header";
import { TableColumnsPicker } from "@/components/table-columns-picker";
import {
  INVENTORY_STOCK_COLUMNS,
  hideTableColumnHref,
  isTableColumnVisible,
  resolveTableColumnVisibility,
  tableColumnPickerKey,
} from "@/lib/table-column-visibility";
import { readShowPartImages } from "@/lib/part-list-images";

export const dynamic = "force-dynamic";

export default async function InventoryPage({
  searchParams,
}: {
  searchParams: Record<string, string | string[] | undefined>;
}) {
  const read = (key: string) => (typeof searchParams[key] === "string" ? searchParams[key] : "");
  const q = String(read("q") || "").trim();
  const rawLocation = String(read("location") || "");
  const locationFilter = rawLocation ? Number(rawLocation) : null;
  const rawLevel = String(read("level") || "");
  const levelFilter = rawLevel === "low" || rawLevel === "out" ? rawLevel : "";
  const tab = ["locations", "ledger", "items"].includes(String(read("tab"))) ? String(read("tab")) : "stock";
  const kind = String(read("kind") || "");

  const db = await getDb();
  const finderRequest = parseFinderRequest(searchParams);
  let componentIds: number[] | undefined;
  if (tab === "stock" && hasParametricParams(searchParams)) {
    const finder = await findComponents(db, applyParametricScope(finderRequest.query, "components"));
    const ids = finder.rows.filter((row) => row.kind === "part").map((row) => row.id);
    componentIds = ids.length > 0 ? ids : [-1];
  }
  const qtyMin = String(read("qtyMin") || "").trim();
  const qtyMax = String(read("qtyMax") || "").trim();
  const stockSort = String(read("sort") || "name_asc");
  const stockColumnView = resolveTableColumnVisibility(searchParams, INVENTORY_STOCK_COLUMNS);
  const hideCol = (key: string) => hideTableColumnHref("/inventory", searchParams, INVENTORY_STOCK_COLUMNS, key);
  const showLocation = isTableColumnVisible(stockColumnView.visible, "location");
  const showHere = isTableColumnVisible(stockColumnView.visible, "here");
  const showTotalCol = isTableColumnVisible(stockColumnView.visible, "total");
  const showMinimum = isTableColumnVisible(stockColumnView.visible, "minimum");
  const [locations, stockRaw, totals, movements, items, components, searchMeta, packageProfiles] = await Promise.all([
    listLocations(db),
    listStock(db, {
      q,
      locationId: locationFilter,
      level: levelFilter,
      qtyMin,
      qtyMax,
      componentIds,
    }),
    onHandByComponent(db),
    listMovements(db),
    listPhysicalItems(db),
    searchComponents(db, { q: "", categoryId: null, attributeId: null, value: "", includeArchived: false }),
    tab === "stock" ? loadComponentSearchMeta(db) : Promise.resolve(null),
    tab === "stock" ? listPackageProfiles(db, "component") : Promise.resolve([]),
  ]);
  const stock = tab === "stock" ? sortStockRows(stockRaw, stockSort, totals) : stockRaw;
  const parts = components.map((component) => ({
    id: component.id,
    label: component.manufacturerPartNumber || component.name,
    detail: component.name,
  }));
  const showPics = readShowPartImages(searchParams);
  const packageThumbs =
    showPics && stock.length > 0
      ? await componentPackageThumbs(db, stock.map((lot) => lot.componentId))
      : new Map<number, string>();
  const locationOptions = locations.map((location) => ({ id: location.id, path: locationPath(locations, location.id) }));
  const stockQuery = new URLSearchParams();
  if (q) stockQuery.set("q", q);
  if (locationFilter) stockQuery.set("location", String(locationFilter));
  if (levelFilter) stockQuery.set("level", levelFilter);

  function childrenOf(parentId: number | null): typeof locations {
    return locations.filter((location) => (location.parentId ?? null) === parentId);
  }
  function tree(parentId: number | null, depth: number): ReactNode {
    const nodes = childrenOf(parentId);
    if (nodes.length === 0) return null;
    return (
      <ul className={depth ? "ml-4 border-l border-line pl-3" : "grid gap-2"}>
        {nodes.map((location) => (
          <li key={location.id} className="grid gap-2 rounded-lg border border-line bg-panel p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-medium">{locationPath(locations, location.id)}</p>
              <div className="flex flex-wrap gap-2">
                <ActionPanel label="Rename" title={`Edit ${location.name}`} tone="quiet">
                  <form action={updateLocationAction} className="grid gap-3">
                    <input type="hidden" name="id" value={location.id} />
                    <input type="hidden" name="version" value={location.version} />
                    <input type="hidden" name="tab" value="locations" />
                    <Field label="Name" required><TextInput name="name" defaultValue={location.name} required /></Field>
                    <Field label="Inside">
                      <SelectInput name="parentId" defaultValue={location.parentId ? String(location.parentId) : ""}>
                        <option value="">Top level</option>
                        {locations.filter((item) => item.id !== location.id).map((item) => (
                          <option key={item.id} value={item.id}>{locationPath(locations, item.id)}</option>
                        ))}
                      </SelectInput>
                    </Field>
                    <SubmitButton tone="quiet">Save location</SubmitButton>
                  </form>
                </ActionPanel>
                <ConfirmButton
                  action={deleteLocationAction}
                  title={`Remove ${location.name}`}
                  body="A location can be removed when it has no child locations and no stock."
                  confirmLabel="Remove location"
                  hidden={{ id: location.id, tab: "locations" }}
                >
                  Remove
                </ConfirmButton>
              </div>
            </div>
            {tree(location.id, depth + 1)}
          </li>
        ))}
      </ul>
    );
  }

  const ledger = kind ? movements.filter((movement) => movement.kind === kind) : movements;
  const stockPaneCount = tab === "stock" ? readPaneCount(searchParams) : 1;
  const stockPaneControls = paneControlLinks("/inventory", searchParams, stockPaneCount);
  const stockPanes =
    tab === "stock"
      ? Array.from({ length: stockPaneCount }, (_, index) => slicePage(stock, readPanePage(searchParams, index)))
      : [];
  const page = readPage(searchParams.page);
  if (page > 1) stockQuery.set("page", String(page));
  const stockReturn = `/inventory${stockQuery.toString() ? `?${stockQuery}` : ""}`;
  const stockPage = stockPanes[0] ?? slicePage(stock, page);
  const ledgerPage = slicePage(ledger, page);
  const itemPage = slicePage(items, page);
  function pageHref(target: number) {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(searchParams)) {
      if (key === "page") continue;
      const items = Array.isArray(value) ? value : value !== undefined ? [value] : [];
      for (const item of items) params.append(key, item);
    }
    if (target > 1) params.set("page", String(target));
    else params.delete("page");
    const query = params.toString();
    return `/inventory${query ? `?${query}` : ""}`;
  }
  const sortHref = (next: string) => buildSortHref("/inventory", searchParams, next);
  const nameSort = sortAxis(stockSort, "name_asc", "name_desc");
  const locationSort = sortAxis(stockSort, "location_asc", "location_desc");
  const qtySort = sortAxis(stockSort, "qty_asc", "qty_desc");
  const totalSort = sortAxis(stockSort, "total_asc", "total_desc");

  const mapDefinition = searchMeta
    ? (definition: (typeof searchMeta.definitions)[number]) => ({
        id: definition.id,
        code: definition.code,
        label: definition.label,
        unit: definition.unit,
        dataType: definition.dataType,
        categoryId: definition.categoryId,
        options: definition.options.map((option) => ({ id: option.id, value: option.value })),
      })
    : null;

  return (
    <div className="grid gap-4">
      <PageHeader
        title="Inventory"
        lede="Storage locations, quantity lots, and individually labeled items. Every quantity change is kept as a movement."
        crumbs={[{ href: "/", label: "Laboratory" }, { label: "Inventory" }]}
        actions={
          tab === "locations" ? (
            <ActionPanel label="Add location" title="New location">
              <form action={createLocationAction} className="grid gap-3">
                <input type="hidden" name="tab" value="locations" />
                <Field label="Name" required><TextInput name="name" required /></Field>
                <Field label="Inside">
                  <SelectInput name="parentId" defaultValue="">
                    <option value="">Top level</option>
                    {locations.map((location) => (
                      <option key={location.id} value={location.id}>{locationPath(locations, location.id)}</option>
                    ))}
                  </SelectInput>
                </Field>
                <Field label="Description"><TextInput name="description" /></Field>
                <SubmitButton>Add location</SubmitButton>
              </form>
            </ActionPanel>
          ) : tab === "items" ? (
            <ActionPanel label="Add item" title="New item">
              <form action={physicalItemAction} className="grid gap-3">
                <input type="hidden" name="tab" value="items" />
                <input type="hidden" name="lifecycle" value="active" />
                <Field label="Label" required><TextInput name="label" required /></Field>
                <Field label="Serial number"><TextInput name="serialNumber" /></Field>
                <Field label="Component model"><PartPicker name="componentId" parts={parts} /></Field>
                <Field label="Location">
                  <SelectInput name="locationId" defaultValue="">
                    <option value="">None</option>
                    {locationOptions.map((location) => (
                      <option key={location.id} value={location.id}>{location.path}</option>
                    ))}
                  </SelectInput>
                </Field>
                <Field label="Notes"><TextInput name="notes" /></Field>
                <SubmitButton>Add item</SubmitButton>
              </form>
            </ActionPanel>
          ) : (
            <ActionPanel label="Record movement" title="Record a movement" wide>
              <MovementForm parts={parts} locations={locationOptions} returnTo={stockReturn} tab="stock" />
            </ActionPanel>
          )
        }
      />
      <TabLinks
        current={tab}
        tabs={[
          { id: "stock", href: "/inventory", label: "Stock" },
          { id: "locations", href: "/inventory?tab=locations", label: "Locations" },
          { id: "ledger", href: "/inventory?tab=ledger", label: "Ledger" },
          { id: "items", href: "/inventory?tab=items", label: "Items" },
        ]}
      />

      {tab === "stock" && searchMeta && mapDefinition ? (
        <section>
          <ResizableSearchSplit
            sidebar={
          <ParametricSearchAside
            action="/inventory"
            clearHref="/inventory"
            scope="components"
            searchParams={searchParams}
            categories={searchMeta.categories}
            definitions={searchMeta.definitions.map(mapDefinition)}
            batteryDefinitions={searchMeta.batteryDefinitions.map(mapDefinition)}
            packages={packageProfiles.map((profile) => profile.name)}
            batteryPackages={[]}
            chemistries={[]}
            categoryIds={finderRequest.query.categoryIds}
            constraints={finderRequest.query.constraints}
            includeBatteryModels={false}
            includeBatteryCells={false}
            quantityMinLabel="Qty here from"
            quantityMaxLabel="Qty here to"
            sortMode="stock"
            extra={
              <>
                <Field label="Location">
                  <SelectInput name="location" defaultValue={locationFilter ? String(locationFilter) : ""}>
                    <option value="">All locations</option>
                    {locationOptions.map((location) => (
                      <option key={location.id} value={location.id}>{location.path}</option>
                    ))}
                  </SelectInput>
                </Field>
                <Field label="Stock level">
                  <SelectInput name="level" defaultValue={levelFilter}>
                    <option value="">All levels</option>
                    <option value="low">Low or out</option>
                    <option value="out">Out of stock</option>
                  </SelectInput>
                </Field>
              </>
            }
          >
            <Disclosure title="Columns" defaultOpen={stockColumnView.explicit}>
              <TableColumnsPicker
                remountKey={tableColumnPickerKey(stockColumnView.explicit, stockColumnView.visible)}
                columns={INVENTORY_STOCK_COLUMNS}
                visible={stockColumnView.visible}
                explicit={stockColumnView.explicit}
              />
            </Disclosure>
          </ParametricSearchAside>
            }
          >
          <div className="grid min-w-0 gap-3">
          <FilterChips
            chips={[
              locationFilter ? { label: locationOptions.find((item) => item.id === locationFilter)?.path ?? "Location", href: "/inventory" } : null,
              levelFilter ? { label: levelFilter === "out" ? "Out of stock" : "Low or out", href: "/inventory" } : null,
            ].filter((chip): chip is { label: string; href: string } => Boolean(chip))}
          />
          {stock.length === 0 ? <EmptyState>No matching stock lots. Receive parts with Record movement.</EmptyState> : (
            <ComparePicker action="/catalog/compare">
            <ResultPanesShell
              path="/inventory"
              tableId="inventory-stock"
              paneCount={stockPaneCount}
              addHref={stockPaneControls.addHref}
              collapseHref={stockPaneControls.collapseHref}
              closeHrefs={stockPaneControls.closeHrefs}
            >
              {stockPanes.map((pane, paneIndex) => (
                <div key={paneIndex} className="grid min-w-0 gap-2">
                  <ResizableDataTable tableId="inventory-stock" stack>
                    <thead className="bg-paper text-left text-xs text-muted">
                      <tr>
                        <th className="w-8 px-3 py-2"><input type="checkbox" data-select-all="true" aria-label="Select page" /></th>
                        <th className="px-3 py-2">
                          <SortLink
                            href={sortHref(sortToggle(stockSort, "name_asc", "name_desc"))}
                            active={nameSort.active}
                            direction={nameSort.direction}
                          >
                            Part
                          </SortLink>
                        </th>
                        {showLocation ? (
                          <th className="px-3 py-2" data-col-min="112">
                            <TableColumnHeader label="Location" hideHref={hideCol("location")}>
                              <SortLink
                                href={sortHref(sortToggle(stockSort, "location_asc", "location_desc"))}
                                active={locationSort.active}
                                direction={locationSort.direction}
                              >
                                Location
                              </SortLink>
                            </TableColumnHeader>
                          </th>
                        ) : null}
                        {showHere ? (
                          <th className="px-3 py-2" data-col-min="96">
                            <TableColumnHeader label="Here" hideHref={hideCol("here")}>
                              <SortLink
                                href={sortHref(sortToggle(stockSort, "qty_asc", "qty_desc", true))}
                                active={qtySort.active}
                                direction={qtySort.direction}
                              >
                                Here
                              </SortLink>
                            </TableColumnHeader>
                          </th>
                        ) : null}
                        {showTotalCol ? (
                          <th className="px-3 py-2" data-col-min="72">
                            <TableColumnHeader label="Total" hideHref={hideCol("total")}>
                              <SortLink
                                href={sortHref(sortToggle(stockSort, "total_asc", "total_desc", true))}
                                active={totalSort.active}
                                direction={totalSort.direction}
                              >
                                Total
                              </SortLink>
                            </TableColumnHeader>
                          </th>
                        ) : null}
                        {showMinimum ? (
                          <th className="px-3 py-2" data-col-min="168">
                            <TableColumnHeader label="Minimum" hideHref={hideCol("minimum")}>Minimum</TableColumnHeader>
                          </th>
                        ) : null}
                      </tr>
                    </thead>
                    <tbody>
                      {pane.rows.map((lot) => (
                        <tr key={lot.id} className="border-t border-line" style={accentStyle(lot.accentColor)}>
                          <td className="px-3 py-2" data-stack-skip-label>
                            <input
                              type="checkbox"
                              name="ids"
                              value={lot.componentId}
                              data-label={lot.componentName}
                              aria-label={`Compare ${lot.componentName}`}
                            />
                          </td>
                          <td className="px-3 py-2" data-label="Part" data-entity-part-cell>
                            <div className="flex items-center gap-3">
                              {showPics ? (
                                <Thumb src={lot.imageUrl || packageThumbs.get(lot.componentId)} alt="" className="h-10 w-10" />
                              ) : null}
                              <div className="min-w-0">
                                <Link
                                  href={withFrom(`/catalog/${lot.componentId}`, panePageHref("/inventory", searchParams, paneIndex, pane.page))}
                                  className="font-mono text-xs text-accent"
                                >
                                  {lot.manufacturerPartNumber || "—"}
                                </Link>
                                <div>{lot.componentName}</div>
                              </div>
                            </div>
                          </td>
                          {showLocation ? (
                            <td className="px-3 py-2" data-label="Location">
                              <span className="min-w-0">{lot.locationPath}</span>
                            </td>
                          ) : null}
                          {showHere ? (
                            <td className={`px-3 py-2 font-mono tabular-nums ${levelClass(lot.stockLevel)}`} data-label="Here">
                              <div className="min-w-0 text-right max-md:text-left">
                                <div>
                                  {lot.quantity} {lot.unit}
                                </div>
                                <div className="mt-1">
                                  <StatusBadge value={lot.stockLevel} />
                                </div>
                              </div>
                            </td>
                          ) : null}
                          {showTotalCol ? (
                            <td className="px-3 py-2 font-mono text-xs tabular-nums text-muted" data-label="Total">
                              <span className="min-w-0">
                                {totals.get(lot.componentId) ?? lot.quantity} {lot.unit}
                              </span>
                            </td>
                          ) : null}
                          {showMinimum ? (
                            <td className="px-3 py-2" data-label="Minimum">
                              <form action={minimumAction} className="flex items-center gap-2">
                                <input type="hidden" name="lotId" value={lot.id} />
                                <input type="hidden" name="version" value={lot.version} />
                                <input type="hidden" name="returnTo" value={stockReturn} />
                                <TextInput name="minimumQuantity" defaultValue={lot.minimumQuantity} suffix={lot.unit} className="max-w-[8rem]" />
                                <SubmitButton tone="quiet">Save</SubmitButton>
                              </form>
                            </td>
                          ) : null}
                        </tr>
                      ))}
                    </tbody>
                  </ResizableDataTable>
                  <Pager
                    page={pane.page}
                    totalPages={pane.totalPages}
                    param={panePageParam(paneIndex)}
                    href={(target) => panePageHref("/inventory", searchParams, paneIndex, target)}
                  />
                </div>
              ))}
            </ResultPanesShell>
            </ComparePicker>
          )}
          </div>
          </ResizableSearchSplit>
        </section>
      ) : null}

      {tab === "locations" ? (
        locations.length === 0 ? <EmptyState>No storage locations yet.</EmptyState> : tree(null, 0)
      ) : null}

      {tab === "ledger" ? (
        <section className="grid gap-3">
          <form action="/inventory" className="flex flex-wrap items-end gap-3 rounded-lg border border-line bg-panel p-3">
            <input type="hidden" name="tab" value="ledger" />
            <Field label="Kind">
              <SelectInput name="kind" defaultValue={kind}>
                <option value="">All kinds</option>
                <option value="receive">Receive</option>
                <option value="consume">Consume</option>
                <option value="move">Move</option>
                <option value="adjust">Adjust</option>
              </SelectInput>
            </Field>
            <SubmitButton>Filter</SubmitButton>
          </form>
          {ledger.length === 0 ? <EmptyState>No movements recorded.</EmptyState> : (
            <DataTable>
              <thead className="bg-paper text-left text-xs text-muted">
                <tr>
                  <th className="px-3 py-2">When</th>
                  <th className="px-3 py-2">Kind</th>
                  <th className="px-3 py-2">Part</th>
                  <th className="px-3 py-2">From</th>
                  <th className="px-3 py-2">To</th>
                  <th className="px-3 py-2">Quantity</th>
                  <th className="px-3 py-2">Note</th>
                </tr>
              </thead>
              <tbody>
                {ledgerPage.rows.map((movement) => (
                  <tr key={movement.id} className="border-t border-line">
                    <td className="px-3 py-2 text-xs">{formatWhen(movement.createdAt, true)}</td>
                    <td className="px-3 py-2 capitalize">{movement.kind}</td>
                    <td className="px-3 py-2 font-mono text-xs">{movement.manufacturerPartNumber || movement.componentName}</td>
                    <td className="px-3 py-2 text-xs">{movement.fromLocationPath ?? "—"}</td>
                    <td className="px-3 py-2 text-xs">{movement.toLocationPath ?? "—"}</td>
                    <td className="px-3 py-2 font-mono tabular-nums">{movement.quantity} {movement.unit}</td>
                    <td className="px-3 py-2">{movement.note || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </DataTable>
          )}
          <Pager page={ledgerPage.page} totalPages={ledgerPage.totalPages} href={pageHref} />
        </section>
      ) : null}

      {tab === "items" ? (
        items.length === 0 ? <EmptyState>No individually labeled items yet. Batteries are tracked in the battery lab.</EmptyState> : (
          <ul className="divide-y divide-line overflow-hidden rounded-lg border border-line bg-panel">
            {itemPage.rows.map((item) => (
              <li key={item.id} className="flex flex-wrap items-baseline justify-between gap-3 px-3 py-2 text-sm">
                <span className="font-medium">{item.label}</span>
                <span className="text-xs text-muted">{item.serialNumber || "no serial"} · {item.locationName || "no location"} · {item.lifecycle}</span>
              </li>
            ))}
          </ul>
        )
      ) : null}
      {tab === "items" ? <Pager page={itemPage.page} totalPages={itemPage.totalPages} href={pageHref} /> : null}
    </div>
  );
}
