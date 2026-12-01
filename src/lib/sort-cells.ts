import { compareNumbers } from "@/server/numeric";

export type CellSort =
  | "code_asc"
  | "code_desc"
  | "model_asc"
  | "model_desc"
  | "capacity_asc"
  | "capacity_desc"
  | "retention_asc"
  | "retention_desc"
  | "acquired_desc"
  | "status_asc";

type CellRow = {
  code: string;
  manufacturer: string;
  model: string;
  status: string;
  acquiredOn: string | null;
  analytics: {
    retentionPct: number | null;
    latestCapacity: { capacityMah: string | null } | null;
  };
};

function capacityValue(cell: CellRow) {
  const value = cell.analytics.latestCapacity?.capacityMah;
  return value ? value : null;
}

export function sortBatteryCells<T extends CellRow>(rows: T[], sort: string) {
  const mode = (sort as CellSort) || "code_asc";
  const copy = [...rows];
  copy.sort((left, right) => {
    let cmp = 0;
    if (mode === "code_desc") cmp = right.code.localeCompare(left.code);
    else if (mode === "code_asc") cmp = left.code.localeCompare(right.code);
    else if (mode === "model_asc" || mode === "model_desc") {
      cmp = `${left.manufacturer} ${left.model}`.localeCompare(`${right.manufacturer} ${right.model}`);
      if (mode === "model_desc") cmp = -cmp;
      if (cmp === 0) cmp = left.code.localeCompare(right.code);
    } else if (mode === "capacity_desc" || mode === "capacity_asc") {
      const a = capacityValue(left);
      const b = capacityValue(right);
      if (a === null && b === null) cmp = 0;
      else if (a === null) cmp = 1;
      else if (b === null) cmp = -1;
      else cmp = compareNumbers(a, b);
      if (mode === "capacity_desc") cmp = -cmp;
    } else if (mode === "retention_desc" || mode === "retention_asc") {
      const a = left.analytics.retentionPct;
      const b = right.analytics.retentionPct;
      if (a === null && b === null) cmp = 0;
      else if (a === null) cmp = 1;
      else if (b === null) cmp = -1;
      else cmp = a - b;
      if (mode === "retention_desc") cmp = -cmp;
    } else if (mode === "acquired_desc") {
      const a = left.acquiredOn ?? "";
      const b = right.acquiredOn ?? "";
      cmp = b.localeCompare(a);
    } else if (mode === "status_asc") {
      cmp = left.status.localeCompare(right.status);
      if (cmp === 0) cmp = left.code.localeCompare(right.code);
    } else cmp = left.code.localeCompare(right.code);
    return cmp;
  });
  return copy as T[];
}