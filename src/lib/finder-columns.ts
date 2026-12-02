import type { FinderRequest } from "@/lib/finder-request";
import type { FinderColumn } from "@/server/finder";

export const FINDER_DEFAULT_SHOW_FIELDS = new Set(["mpn", "type", "stock"]);
export const FINDER_DEFAULT_SPEC_LIMIT = 8;

function readMany(value: string | string[] | undefined) {
  if (!value) return [];
  return Array.isArray(value) ? value : [value];
}

function cloneSearchParams(searchParams: Record<string, string | string[] | undefined>) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(searchParams)) {
    for (const item of readMany(value)) params.append(key, item);
  }
  return params;
}

export type FinderTableColumns = {
  showManufacturer: boolean;
  showPartNumber: boolean;
  showType: boolean;
  showStock: boolean;
  tableColumns: FinderColumn[];
};

export function resolveFinderTableColumns(
  request: FinderRequest,
  result: { columns: FinderColumn[]; rows: { manufacturer: string; manufacturerPartNumber: string }[] },
): FinderTableColumns {
  const activeConstraintIds = new Set(
    request.query.constraints
      .filter((c) => c.min || c.max || c.text || c.enumValue || c.boolValue)
      .map((c) => c.definitionId),
  );

  if (request.explicitColumns) {
    const chosen = new Set(request.chosenColumnIds);
    return {
      showManufacturer: request.chosenFields.has("manufacturer"),
      showPartNumber: request.chosenFields.has("mpn"),
      showType: request.chosenFields.has("type"),
      showStock: request.chosenFields.has("stock"),
      tableColumns: result.columns.filter((column) => chosen.has(column.id)),
    };
  }

  const showManufacturer = false;
  const showPartNumber = FINDER_DEFAULT_SHOW_FIELDS.has("mpn");
  const showType = FINDER_DEFAULT_SHOW_FIELDS.has("type");
  const showStock = FINDER_DEFAULT_SHOW_FIELDS.has("stock");

  const tableColumns = result.columns
    .filter((column) => column.importance === "primary" || activeConstraintIds.has(column.id))
    .sort((left, right) => left.sort - right.sort || left.label.localeCompare(right.label))
    .slice(0, FINDER_DEFAULT_SPEC_LIMIT);

  return { showManufacturer, showPartNumber, showType, showStock, tableColumns };
}

export function finderColumnPickerKey(request: FinderRequest, resolved: FinderTableColumns) {
  const specIds = resolved.tableColumns.map((column) => column.id).sort((a, b) => a - b).join(",");
  return `${request.explicitColumns ? 1 : 0}:${resolved.showManufacturer ? 1 : 0}:${resolved.showPartNumber ? 1 : 0}:${resolved.showType ? 1 : 0}:${resolved.showStock ? 1 : 0}:${specIds}`;
}

export function finderHideColumnHref(
  path: string,
  searchParams: Record<string, string | string[] | undefined>,
  request: FinderRequest,
  result: { columns: FinderColumn[]; rows: { manufacturer: string; manufacturerPartNumber: string }[] },
  target: { kind: "show"; field: string } | { kind: "col"; id: number },
) {
  const current = resolveFinderTableColumns(request, result);
  const params = cloneSearchParams(searchParams);
  params.delete("cols");
  params.delete("show");
  params.delete("col");
  params.set("cols", "1");

  if (current.showManufacturer && !(target.kind === "show" && target.field === "manufacturer")) {
    params.append("show", "manufacturer");
  }
  if (current.showPartNumber && !(target.kind === "show" && target.field === "mpn")) {
    params.append("show", "mpn");
  }
  if (current.showType && !(target.kind === "show" && target.field === "type")) {
    params.append("show", "type");
  }
  if (current.showStock && !(target.kind === "show" && target.field === "stock")) {
    params.append("show", "stock");
  }
  for (const column of current.tableColumns) {
    if (target.kind === "col" && target.id === column.id) continue;
    params.append("col", String(column.id));
  }
  return `${path}?${params.toString()}`;
}