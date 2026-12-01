import { categoryPath } from "@/server/catalog";
import { BATTERY_FIELDS } from "@/lib/battery-fields";
import { findComponents, type FinderConstraint, type FinderQuery, type FinderRow, type FinderColumn } from "@/server/finder";
import type { AppDatabase } from "@/db/client";

export type FinderRequest = {
  query: FinderQuery;
  explicitColumns: boolean;
  chosenColumnIds: number[];
  chosenFields: Set<string>;
};

export type ExportTable = {
  conditions: string[] | null;
  headers: string[];
  rows: string[][];
};

function one(value: string | string[] | undefined) {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

function many(value: string | string[] | undefined) {
  if (!value) return [];
  return Array.isArray(value) ? value : [value];
}

export function parseFinderRequest(searchParams: Record<string, string | string[] | undefined>): FinderRequest {
  const categoryIds = many(searchParams.type).map(Number).filter((id) => Number.isInteger(id) && id > 0);
  const constraintIds = new Set<number>();
  for (const key of Object.keys(searchParams)) {
    const match = /^(?:min|max|text|enum|bool)_(-?\d+)$/.exec(key);
    if (match) constraintIds.add(Number(match[1]));
  }
  const constraints: FinderConstraint[] = [...constraintIds].map((id) => ({
    definitionId: id,
    min: one(searchParams[`min_${id}`]),
    max: one(searchParams[`max_${id}`]),
    text: one(searchParams[`text_${id}`]),
    enumValue: one(searchParams[`enum_${id}`]),
    boolValue: one(searchParams[`bool_${id}`]) === "yes" || one(searchParams[`bool_${id}`]) === "no"
      ? (one(searchParams[`bool_${id}`]) as "yes" | "no")
      : "",
  }));
  const stockValue = one(searchParams.stock);
  return {
    query: {
      q: one(searchParams.q),
      categoryIds,
      manufacturer: one(searchParams.manufacturer),
      packageText: one(searchParams.package),
      packageNames: many(searchParams.pkg),
      chemistryNames: many(searchParams.chem),
      stock: stockValue === "in" || stockValue === "out" ? stockValue : "any",
      stockMin: one(searchParams.qtyMin),
      stockMax: one(searchParams.qtyMax),
      includeArchived: one(searchParams.archived) === "1",
      includeBatteryModels: many(searchParams.battery).includes("models"),
      includeBatteryCells: many(searchParams.battery).includes("cells"),
      constraints,
      sort: one(searchParams.sort) || "name_asc",
    },
    explicitColumns: one(searchParams.cols) === "1",
    chosenColumnIds: many(searchParams.col).map(Number).filter((id) => Number.isInteger(id) && id > 0),
    chosenFields: new Set(many(searchParams.show)),
  };
}

export async function buildFinderExport(db: AppDatabase, request: FinderRequest, includeConditions: boolean): Promise<ExportTable> {
  const result = await findComponents(db, request.query);
  const columns = request.explicitColumns
    ? result.columns.filter((column) => request.chosenColumnIds.includes(column.id))
    : result.columns;
  const showManufacturer = request.explicitColumns ? request.chosenFields.has("manufacturer") : result.rows.some((row) => row.manufacturer);
  const showPartNumber = request.explicitColumns ? request.chosenFields.has("mpn") : result.rows.some((row) => row.manufacturerPartNumber);
  const showType = request.explicitColumns ? request.chosenFields.has("type") : true;
  const showStock = request.explicitColumns ? request.chosenFields.has("stock") : true;
  const headers = ["Part"];
  if (showManufacturer) headers.push("Manufacturer");
  if (showPartNumber) headers.push("MPN");
  if (showType) headers.push("Type");
  if (showStock) headers.push("On hand");
  for (const column of columns) headers.push(column.unit ? `${column.label} (${column.unit})` : column.label);
  const rows = result.rows.map((row) => rowCells(row, columns, showManufacturer, showPartNumber, showType, showStock));
  return {
    conditions: includeConditions ? conditionLines(result.categories, [...result.allDefinitions, ...result.batteryDefinitions, ...BATTERY_FIELDS], request.query) : null,
    headers,
    rows,
  };
}

function rowCells(row: FinderRow, columns: FinderColumn[], manufacturer: boolean, partNumber: boolean, type: boolean, stock: boolean) {
  const cells = [row.name];
  if (manufacturer) cells.push(row.manufacturer);
  if (partNumber) cells.push(row.manufacturerPartNumber);
  if (type) cells.push(row.category);
  if (stock) cells.push(row.onHand);
  for (const column of columns) cells.push(row.specs[column.id] ?? "");
  return cells;
}

function conditionLines(
  categories: { id: number; name: string; parentId: number | null }[],
  definitions: { id: number; label: string; unit: string | null }[],
  query: FinderQuery,
) {
  const lines = [
    `Text: ${query.q || "-"}`,
    `Manufacturer: ${query.manufacturer || "-"}`,
    `Package contains: ${query.packageText || "-"}`,
    `Packages: ${query.packageNames.length ? query.packageNames.join(", ") : "Any"}`,
    `Chemistries: ${query.chemistryNames.length ? query.chemistryNames.join(", ") : "Any"}`,
    `Stock: ${query.stock === "in" ? "In stock" : query.stock === "out" ? "Not in stock" : "Any"}`,
    `Archived: ${query.includeArchived ? "included" : "excluded"}`,
    `Sort: ${sortLabel(query.sort, definitions)}`,
    `Types: ${query.categoryIds.length ? query.categoryIds.map((id) => categoryPath(categories, id)).filter(Boolean).join("; ") : "Any"}`,
    `Batteries: ${[query.includeBatteryModels ? "models" : "", query.includeBatteryCells ? "cells" : ""].filter(Boolean).join(", ") || "not included"}`,
  ];
  for (const constraint of query.constraints) {
    const definition = definitions.find((item) => item.id === constraint.definitionId);
    if (!definition) continue;
    const label = definition.unit ? `${definition.label} (${definition.unit})` : definition.label;
    if (constraint.min) lines.push(`${label} min: ${constraint.min}`);
    if (constraint.max) lines.push(`${label} max: ${constraint.max}`);
    if (constraint.text) lines.push(`${label} contains: ${constraint.text}`);
    if (constraint.enumValue) lines.push(`${label}: ${constraint.enumValue}`);
    if (constraint.boolValue) lines.push(`${label}: ${constraint.boolValue}`);
  }
  return lines;
}

function sortLabel(sort: string, definitions: { id: number; label: string; unit: string | null }[]) {
  if (sort === "name_desc") return "Name (Z-A)";
  if (sort === "manufacturer") return "Manufacturer (A–Z)";
  if (sort === "newest") return "Newest first";
  if (sort === "stock_desc") return "Most on hand";
  const spec = /^spec_(\d+)_(asc|desc)$/.exec(sort);
  if (spec) {
    const definition = definitions.find((item) => item.id === Number(spec[1]));
    const name = definition ? `${definition.label}${definition.unit ? ` (${definition.unit})` : ""}` : `Specification ${spec[1]}`;
    return `${name}, ${spec[2] === "asc" ? "lowest first" : "highest first"}`;
  }
  return "Name (A–Z)";
}

export function finderToCsv(table: ExportTable) {
  const lines: string[] = [];
  if (table.conditions) {
    lines.push("# Veltrium parametric search");
    for (const line of table.conditions) lines.push(`# ${line.replace(/\r?\n/g, " ")}`);
    lines.push("#");
  }
  lines.push(table.headers.map(csvCell).join(","));
  for (const row of table.rows) lines.push(row.map(csvCell).join(","));
  return `\uFEFF${lines.join("\n")}\n`;
}

export function finderToJson(table: ExportTable) {
  const records = table.rows.map((row) => Object.fromEntries(table.headers.map((header, index) => [header, row[index] ?? ""])));
  const body = table.conditions ? { conditions: table.conditions, columns: table.headers, rows: records } : { columns: table.headers, rows: records };
  return `${JSON.stringify(body, null, 2)}\n`;
}

function csvCell(value: string) {
  if (/[",\n\r]/.test(value)) return `"${value.replace(/"/g, '""')}"`;
  return value;
}

const PAGE_W = 842;
const PAGE_H = 595;
const MARGIN = 32;

export function finderToPdf(table: ExportTable) {
  const streams = layoutPdf(table);
  return assemblePdf(streams);
}

function layoutPdf(table: ExportTable) {
  const pages: string[][] = [];
  let ops: string[] = [];
  let y = PAGE_H - MARGIN;
  const fontSize = Math.max(6, Math.min(8, Math.floor(520 / Math.max(table.headers.length, 1))));
  const rowH = fontSize + 5;
  const colW = (PAGE_W - MARGIN * 2) / Math.max(table.headers.length, 1);
  const maxChars = Math.max(4, Math.floor(colW / (fontSize * 0.48)));

  function flush() {
    if (ops.length === 0) return;
    pages.push(ops);
    ops = [];
    y = PAGE_H - MARGIN;
  }
  function write(value: string, x: number, size: number) {
    ops.push(`BT /F1 ${size} Tf 1 0 0 1 ${x.toFixed(1)} ${y.toFixed(1)} Tm (${pdfText(value)}) Tj ET`);
  }
  function rule() {
    ops.push(`0.75 w 0.7 0.75 0.8 RG ${MARGIN} ${(y - 2).toFixed(1)} m ${(PAGE_W - MARGIN).toFixed(1)} ${(y - 2).toFixed(1)} l S`);
  }
  function columnHeader() {
    if (y < MARGIN + rowH) flush();
    table.headers.forEach((header, index) => write(clip(header, maxChars), MARGIN + index * colW, fontSize));
    rule();
    y -= rowH;
  }

  write("Veltrium search", MARGIN, 14);
  y -= 18;
  if (table.conditions) {
    for (const line of table.conditions) {
      if (y < MARGIN + rowH) flush();
      write(clip(line, 150), MARGIN, 8);
      y -= 11;
    }
    y -= 6;
  }
  columnHeader();
  for (const row of table.rows) {
    if (y < MARGIN + rowH) {
      flush();
      columnHeader();
    }
    row.forEach((cell, index) => write(clip(cell, maxChars), MARGIN + index * colW, fontSize));
    y -= rowH;
  }
  if (table.rows.length === 0) {
    write("No components match these filters.", MARGIN, 9);
  }
  if (ops.length) pages.push(ops);
  return pages.map((page) => page.join("\n"));
}

function clip(value: string, max: number) {
  if (value.length <= max) return value;
  return `${value.slice(0, Math.max(1, max - 1))}…`;
}

function pdfText(value: string) {
  const latin = [...value].map((char) => {
    const code = char.codePointAt(0) ?? 63;
    if (char === "…") return "...";
    if (code === 0x20 || (code >= 33 && code <= 126) || (code >= 160 && code <= 255)) return char;
    return "?";
  }).join("");
  return latin.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
}

function assemblePdf(streams: string[]) {
  const contents = streams.length > 0 ? streams : ["BT /F1 12 Tf 1 0 0 1 32 560 Tm (Veltrium search) Tj ET"];
  const fontId = 3 + contents.length * 2;
  const objects = new Map<number, string>();
  const pageIds: number[] = [];
  contents.forEach((stream, index) => {
    const pageId = 3 + index * 2;
    const contentId = pageId + 1;
    pageIds.push(pageId);
    objects.set(contentId, `${contentId} 0 obj << /Length ${Buffer.byteLength(stream, "latin1")} >> stream\n${stream}\nendstream endobj\n`);
    objects.set(pageId, `${pageId} 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_W} ${PAGE_H}] /Contents ${contentId} 0 R /Resources << /Font << /F1 ${fontId} 0 R >> >> >> endobj\n`);
  });
  objects.set(1, "1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n");
  objects.set(2, `2 0 obj << /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${pageIds.length} >> endobj\n`);
  objects.set(fontId, `${fontId} 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj\n`);

  const header = "%PDF-1.4\n";
  const ids = [...objects.keys()].sort((a, b) => a - b);
  let body = header;
  const offsets = new Map<number, number>();
  for (const id of ids) {
    offsets.set(id, Buffer.byteLength(body, "latin1"));
    body += objects.get(id);
  }
  const xrefAt = Buffer.byteLength(body, "latin1");
  let xref = `xref\n0 ${ids.length + 1}\n0000000000 65535 f \n`;
  for (const id of ids) {
    xref += `${String(offsets.get(id)).padStart(10, "0")} 00000 n \n`;
  }
  body += xref;
  body += `trailer << /Size ${ids.length + 1} /Root 1 0 R >>\nstartxref\n${xrefAt}\n%%EOF`;
  return Buffer.from(body, "latin1");
}
