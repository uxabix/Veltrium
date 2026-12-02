function readMany(value: string | string[] | undefined) {
  if (!value) return [];
  return Array.isArray(value) ? value : [value];
}

function readOne(value: string | string[] | undefined) {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

function cloneSearchParams(searchParams: Record<string, string | string[] | undefined>) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(searchParams)) {
    for (const item of readMany(value)) params.append(key, item);
  }
  return params;
}

export type TableColumnChoice = { key: string; label: string };

export const CATALOG_TABLE_COLUMNS: TableColumnChoice[] = [
  { key: "category", label: "Category" },
  { key: "specs", label: "Specifications" },
  { key: "stock", label: "On hand" },
  { key: "lifecycle", label: "State" },
];

export const INVENTORY_STOCK_COLUMNS: TableColumnChoice[] = [
  { key: "location", label: "Location" },
  { key: "here", label: "Here" },
  { key: "total", label: "Total" },
  { key: "minimum", label: "Minimum" },
];

export function resolveTableColumnVisibility(
  searchParams: Record<string, string | string[] | undefined>,
  columns: TableColumnChoice[],
) {
  const allKeys = columns.map((column) => column.key);
  const legacyHidden = new Set(readMany(searchParams.hide));
  const explicit = readOne(searchParams.tcols) === "1" || legacyHidden.size > 0;
  const chosen = new Set(readMany(searchParams.tcol));

  let visible: Set<string>;
  if (chosen.size > 0) {
    visible = new Set(allKeys.filter((key) => chosen.has(key)));
  } else if (legacyHidden.size > 0) {
    visible = new Set(allKeys.filter((key) => !legacyHidden.has(key)));
  } else if (readOne(searchParams.tcols) === "1") {
    visible = new Set();
  } else {
    visible = new Set(allKeys);
  }

  return { explicit, visible };
}

export function isTableColumnVisible(visible: Set<string>, key: string) {
  return visible.has(key);
}

export function tableColumnPickerKey(explicit: boolean, visible: Set<string>) {
  return `${explicit ? 1 : 0}:${[...visible].sort().join(",")}`;
}

export function setTableColumnsHref(
  path: string,
  searchParams: Record<string, string | string[] | undefined>,
  columns: TableColumnChoice[],
  visible: Set<string>,
) {
  const params = cloneSearchParams(searchParams);
  params.delete("hide");
  params.delete("tcols");
  params.delete("tcol");
  if (visible.size === columns.length) {
    return `${path}?${params.toString()}`;
  }
  params.set("tcols", "1");
  for (const key of [...visible].sort()) params.append("tcol", key);
  return `${path}?${params.toString()}`;
}

export function hideTableColumnHref(
  path: string,
  searchParams: Record<string, string | string[] | undefined>,
  columns: TableColumnChoice[],
  columnKey: string,
) {
  const { visible } = resolveTableColumnVisibility(searchParams, columns);
  const next = new Set(visible);
  next.delete(columnKey);
  return setTableColumnsHref(path, searchParams, columns, next);
}

/** @deprecated use resolveTableColumnVisibility */
export function readHiddenTableColumns(searchParams: Record<string, string | string[] | undefined>) {
  const combined = [...CATALOG_TABLE_COLUMNS, ...INVENTORY_STOCK_COLUMNS];
  const { visible } = resolveTableColumnVisibility(searchParams, combined);
  const hidden = new Set<string>();
  for (const column of combined) {
    if (!visible.has(column.key)) hidden.add(column.key);
  }
  return hidden;
}