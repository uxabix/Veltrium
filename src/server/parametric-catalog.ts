import type { AppDatabase } from "@/db/client";
import { categoryPath, listAttributeDefinitions, listCategories, searchComponentsPaged, type CatalogFilters } from "@/server/catalog";
import { findComponents } from "@/server/finder";
import { parseFinderRequest } from "@/server/finder-export";
import { applyParametricScope, hasParametricParams } from "@/lib/parametric-search";

export async function loadComponentSearchMeta(db: AppDatabase) {
  const [categories, definitions, batteryDefinitions] = await Promise.all([
    listCategories(db),
    listAttributeDefinitions(db, "component"),
    listAttributeDefinitions(db, "battery_model"),
  ]);
  return { categories, definitions, batteryDefinitions };
}

export async function catalogRowsFromSearch(
  db: AppDatabase,
  searchParams: Record<string, string | string[] | undefined>,
  baseFilters: CatalogFilters,
) {
  if (!hasParametricParams(searchParams)) {
    return searchComponentsPaged(db, baseFilters);
  }
  const request = parseFinderRequest(searchParams);
  const query = applyParametricScope(request.query, "components");
  const sortKey = baseFilters.sort ?? request.query.sort ?? "name_asc";
  const finder = await findComponents(db, { ...query, sort: sortKey });
  const partRows = finder.rows.filter((row) => row.kind === "part");
  const ids = partRows.map((row) => row.id);
  if (ids.length === 0) {
    return { rows: [], total: 0, page: 1, totalPages: 1, pageSize: baseFilters.pageSize ?? 25 };
  }
  const all = await searchComponentsPaged(db, { ...baseFilters, page: 1, pageSize: 10_000 });
  const idSet = new Set(ids);
  const order = new Map(partRows.map((row, index) => [row.id, index]));
  let rows = all.rows
    .filter((row) => idSet.has(row.id))
    .sort((left, right) => (order.get(left.id) ?? 0) - (order.get(right.id) ?? 0));
  const pageSize = baseFilters.pageSize ?? 25;
  const total = rows.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(Math.max(1, baseFilters.page ?? 1), totalPages);
  rows = rows.slice((page - 1) * pageSize, page * pageSize);
  return { rows, total, page, totalPages, pageSize };
}