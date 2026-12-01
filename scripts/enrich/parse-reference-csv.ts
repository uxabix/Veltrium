import { readFileSync } from "fs";

export type ReferenceRow = {
  icName: string;
  source: string;
  description: string;
  package: string;
  originality: string;
};

/** Parse the reference CSV with multiline quoted fields. */
export function loadReferenceCsv(path: string): ReferenceRow[] {
  const text = readFileSync(path, "utf8");
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          cell += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        cell += ch;
      }
      continue;
    }
    if (ch === '"') {
      inQuotes = true;
      continue;
    }
    if (ch === ",") {
      row.push(cell);
      cell = "";
      continue;
    }
    if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(cell);
      cell = "";
      if (row.some((c) => c.trim())) rows.push(row);
      row = [];
      continue;
    }
    cell += ch;
  }
  if (cell || row.length) {
    row.push(cell);
    if (row.some((c) => c.trim())) rows.push(row);
  }
  if (rows.length < 2) return [];
  const header = rows[0].map((h) => h.trim());
  const idx = (name: string) => header.findIndex((h) => h.toLowerCase() === name.toLowerCase());
  const nameI = idx("IC Name");
  const sourceI = idx("Source");
  const descI = idx("Description");
  const pkgI = idx("Package");
  const origI = idx("Original/Fake");
  const out: ReferenceRow[] = [];
  for (let r = 1; r < rows.length; r++) {
    const line = rows[r];
    const icName = (line[nameI] ?? "").trim();
    if (!icName) continue;
    out.push({
      icName,
      source: (line[sourceI] ?? "").trim(),
      description: (line[descI] ?? "").trim(),
      package: (line[pkgI] ?? "").trim(),
      originality: (line[origI] ?? "").trim(),
    });
  }
  return out;
}

export function corePartKey(mpn: string, name?: string): string {
  const raw = (mpn || name || "").trim();
  const base = raw.split("[")[0].split("(")[0].trim();
  return base.replace(/\s+/g, "").toUpperCase();
}

export function buildReferenceIndex(rows: ReferenceRow[]): Map<string, ReferenceRow> {
  const map = new Map<string, ReferenceRow>();
  for (const row of rows) {
    const key = corePartKey(row.icName);
    if (!map.has(key)) map.set(key, row);
    map.set(row.icName.trim().toUpperCase(), row);
  }
  return map;
}