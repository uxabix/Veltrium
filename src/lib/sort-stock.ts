import { compareNumbers } from "@/server/numeric";

export type StockSort =
  | "name_asc"
  | "name_desc"
  | "location_asc"
  | "location_desc"
  | "qty_asc"
  | "qty_desc"
  | "total_asc"
  | "total_desc";

type StockRow = {
  componentName: string;
  locationPath: string;
  quantity: string;
  componentId: number;
};

export function sortStockRows<T extends StockRow>(rows: T[], sort: string, totals: Map<number, string>) {
  const mode = (sort as StockSort) || "name_asc";
  const copy = [...rows];
  copy.sort((left, right) => {
    let cmp = 0;
    if (mode === "name_desc") cmp = right.componentName.localeCompare(left.componentName);
    else if (mode === "name_asc") cmp = left.componentName.localeCompare(right.componentName);
    else if (mode === "location_desc") cmp = right.locationPath.localeCompare(left.locationPath);
    else if (mode === "location_asc") cmp = left.locationPath.localeCompare(right.locationPath);
    else if (mode === "qty_desc") cmp = -compareNumbers(left.quantity, right.quantity);
    else if (mode === "qty_asc") cmp = compareNumbers(left.quantity, right.quantity);
    else if (mode === "total_desc") cmp = -compareNumbers(totals.get(left.componentId) ?? left.quantity, totals.get(right.componentId) ?? right.quantity);
    else if (mode === "total_asc") cmp = compareNumbers(totals.get(left.componentId) ?? left.quantity, totals.get(right.componentId) ?? right.quantity);
    else cmp = left.componentName.localeCompare(right.componentName);
    if (cmp !== 0) return cmp;
    return left.locationPath.localeCompare(right.locationPath);
  });
  return copy as T[];
}