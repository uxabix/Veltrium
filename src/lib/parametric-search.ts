import type { FinderQuery } from "@/server/finder";

export type ParametricScope = "all" | "components" | "batteries";

export function readSearchOne(value: string | string[] | undefined) {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

export function readSearchMany(value: string | string[] | undefined) {
  if (!value) return [];
  return Array.isArray(value) ? value : [value];
}

export function hasParametricParams(searchParams: Record<string, string | string[] | undefined>) {
  if (readSearchOne(searchParams.q).trim()) return true;
  if (readSearchOne(searchParams.manufacturer).trim()) return true;
  if (readSearchMany(searchParams.type).length > 0) return true;
  if (readSearchMany(searchParams.battery).length > 0) return true;
  if (readSearchMany(searchParams.pkg).length > 0) return true;
  if (readSearchMany(searchParams.chem).length > 0) return true;
  if (readSearchOne(searchParams.qtyMin).trim() || readSearchOne(searchParams.qtyMax).trim()) return true;
  const stock = readSearchOne(searchParams.stock);
  if (stock === "in" || stock === "out") return true;
  for (const key of Object.keys(searchParams)) {
    if (/^(?:min|max|text|enum|bool)_(-?\d+)$/.test(key) && readSearchOne(searchParams[key]).trim()) return true;
  }
  return false;
}

export function applyParametricScope(query: FinderQuery, scope: ParametricScope): FinderQuery {
  if (scope === "components") {
    return { ...query, includeBatteryModels: false, includeBatteryCells: false };
  }
  if (scope === "batteries") {
    const cells = query.includeBatteryCells || (!query.includeBatteryModels && !query.includeBatteryCells);
    return {
      ...query,
      categoryIds: [],
      includeBatteryModels: query.includeBatteryModels,
      includeBatteryCells: cells,
    };
  }
  return query;
}