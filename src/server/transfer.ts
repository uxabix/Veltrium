import { asc, eq } from "drizzle-orm";
import type { AppDatabase } from "@/db/client";
import { batteries, batteryModels, batteryTests, bomLines, componentCategories, components, projects, stockLots } from "@/db/schema";
import { AppError } from "./errors";
import {
  createCategory,
  createComponent,
  listAttributeDefinitions,
  listCategories,
  saveComponentAttributes,
  updateComponent,
} from "./catalog";
import { applyStockMovement, createLocation, listLocations, locationPath } from "./inventory";
import { buildSnapshot, importSnapshot, parseSnapshot, snapshotToJson, type ImportReport, type Snapshot } from "./snapshot";

export { buildSnapshot, parseSnapshot, snapshotToJson, type ImportReport, type Snapshot };

export async function componentsToCsv(db: AppDatabase) {
  const rows = await db.select().from(components).orderBy(asc(components.name));
  const categories = await db.select().from(componentCategories);
  const categoryName = new Map(categories.map((category) => [category.id, category.name]));
  const lines = ["category,manufacturer,manufacturer_part_number,name,description,datasheet_url,lifecycle"];
  for (const component of rows) {
    lines.push(
      [
        component.categoryId ? categoryName.get(component.categoryId) ?? "" : "",
        component.manufacturer,
        component.manufacturerPartNumber,
        component.name,
        component.description,
        component.datasheetUrl ?? "",
        component.lifecycle,
      ]
        .map(csvCell)
        .join(","),
    );
  }
  return lines.join("\n");
}

export async function stockToCsv(db: AppDatabase) {
  const lots = await db.select().from(stockLots);
  const locations = await listLocations(db);
  const allComponents = await db.select().from(components);
  const byId = new Map(allComponents.map((component) => [component.id, component]));
  const lines = ["manufacturer_part_number,location,quantity,minimum_quantity"];
  for (const lot of lots) {
    lines.push(
      [byId.get(lot.componentId)?.manufacturerPartNumber ?? "", locationPath(locations, lot.locationId), lot.quantity, lot.minimumQuantity]
        .map(csvCell)
        .join(","),
    );
  }
  return lines.join("\n");
}

export async function batteriesToCsv(db: AppDatabase) {
  const cells = await db.select().from(batteries).orderBy(asc(batteries.code));
  const models = await db.select().from(batteryModels);
  const locations = await listLocations(db);
  const modelById = new Map(models.map((model) => [model.id, model]));
  const lines = ["code,manufacturer,model,status,location,acquired_on,notes"];
  for (const cell of cells) {
    const model = modelById.get(cell.batteryModelId);
    lines.push(
      [
        cell.code,
        model?.manufacturer ?? "",
        model?.model ?? "",
        cell.status,
        cell.locationId ? locationPath(locations, cell.locationId) : "",
        cell.acquiredOn ?? "",
        cell.notes,
      ]
        .map(csvCell)
        .join(","),
    );
  }
  return lines.join("\n");
}

export async function testsToCsv(db: AppDatabase) {
  const rows = await db.select().from(batteryTests).orderBy(asc(batteryTests.id));
  const cells = await db.select().from(batteries);
  const byId = new Map(cells.map((cell) => [cell.id, cell.code]));
  const lines = ["battery_code,tested_at,kind,voltage_v,internal_resistance_mohm,capacity_mah,custom_label,custom_value,custom_unit,notes,voided,void_reason"];
  for (const test of rows) {
    lines.push(
      [
        byId.get(test.batteryId) ?? "",
        test.testedAt.toISOString(),
        test.kind,
        test.voltageV ?? "",
        test.internalResistanceMohm ?? "",
        test.capacityMah ?? "",
        test.customLabel ?? "",
        test.customValue ?? "",
        test.customUnit ?? "",
        test.notes,
        test.voided ? "yes" : "no",
        test.voidReason ?? "",
      ]
        .map(csvCell)
        .join(","),
    );
  }
  return lines.join("\n");
}

export async function projectsToCsv(db: AppDatabase) {
  const projectRows = await db.select().from(projects).orderBy(asc(projects.name));
  const linesRows = await db.select().from(bomLines);
  const allComponents = await db.select().from(components);
  const byId = new Map(allComponents.map((component) => [component.id, component.manufacturerPartNumber]));
  const lines = ["project,status,manufacturer_part_number,quantity_required,reference_designators,notes"];
  for (const project of projectRows) {
    const projectLines = linesRows.filter((line) => line.projectId === project.id);
    if (projectLines.length === 0) {
      lines.push([project.name, project.status, "", "", "", project.summary].map(csvCell).join(","));
    }
    for (const line of projectLines) {
      lines.push(
        [project.name, project.status, byId.get(line.componentId) ?? "", line.quantityRequired, line.referenceDesignators, line.notes]
          .map(csvCell)
          .join(","),
      );
    }
  }
  return lines.join("\n");
}

function csvCell(value: string) {
  if (/[",\n]/.test(value)) return `"${value.replace(/"/g, '""')}"`;
  return value;
}

export function parseCsv(text: string): Record<string, string>[] {
  const lines = text.split(/\r?\n/).filter((line) => line.trim() && !line.trim().startsWith("#"));
  if (lines.length < 2) throw new AppError("The CSV file needs a header row and at least one data row.");
  const headers = splitCsvLine(lines[0]).map((header) => header.trim());
  return lines
    .slice(1)
    .map((line, index) => {
      const cells = splitCsvLine(line);
      if (cells.every((cell) => cell.trim() === "")) return null;
      const row: Record<string, string> = {};
      headers.forEach((header, cellIndex) => {
        row[header] = (cells[cellIndex] ?? "").trim();
      });
      if (!headers.some((header) => row[header])) throw new AppError(`Row ${index + 2} is empty.`);
      return row;
    })
    .filter((row): row is Record<string, string> => row !== null);
}

function splitCsvLine(line: string): string[] {
  const cells: string[] = [];
  let current = "";
  let quoted = false;
  for (let index = 0; index < line.length; index += 1) {
    const char = line[index];
    if (char === '"') {
      if (quoted && line[index + 1] === '"') {
        current += '"';
        index += 1;
      } else {
        quoted = !quoted;
      }
    } else if (char === "," && !quoted) {
      cells.push(current);
      current = "";
    } else {
      current += char;
    }
  }
  if (quoted) throw new AppError("The CSV file has an unterminated quoted value.");
  cells.push(current);
  return cells;
}

export async function importRecords(db: AppDatabase, kind: "snapshot" | "components" | "stock", text: string) {
  const report = await db.transaction(async (tx) => executeImport(tx as unknown as AppDatabase, kind, text));
  const { notifyLabDataChanged } = await import("@/db/lab-guard");
  notifyLabDataChanged(db);
  return report;
}

export async function previewRecords(db: AppDatabase, kind: "snapshot" | "components" | "stock", text: string) {
  const box: { report?: ImportReport } = {};
  try {
    await db.transaction(async (tx) => {
      box.report = await executeImport(tx as unknown as AppDatabase, kind, text);
      throw new Error("PREVIEW_ROLLBACK");
    });
  } catch (error) {
    if (error instanceof Error && error.message === "PREVIEW_ROLLBACK" && box.report) return box.report;
    throw error;
  }
  throw new AppError("The preview did not complete.");
}

async function executeImport(db: AppDatabase, kind: "snapshot" | "components" | "stock", text: string) {
  if (text.length > 20_000_000) throw new AppError("The file is larger than 20 MB.");
  if (kind === "snapshot") return importSnapshot(db, parseSnapshot(text));
  const rows = parseCsv(text);
  if (kind === "components") return importComponentCsv(db, rows);
  return importStockCsv(db, rows);
}

async function importComponentCsv(db: AppDatabase, rows: Record<string, string>[]): Promise<ImportReport> {
  const report: ImportReport = { created: 0, updated: 0, skipped: 0, notes: [] };
  for (const row of rows) {
    const name = row.name || row.manufacturer_part_number;
    if (!name) throw new AppError("Each component row needs a name or manufacturer_part_number.");
    if (row.category) await ensureCategory(db, row.category, "", report);
    await upsertComponent(
      db,
      {
        manufacturer: row.manufacturer ?? "",
        manufacturerPartNumber: row.manufacturer_part_number ?? "",
        name,
        description: row.description ?? "",
        datasheetUrl: row.datasheet_url || null,
        categoryName: row.category || null,
        lifecycle: row.lifecycle === "archived" ? "archived" : "active",
        attributes: {},
      },
      report,
    );
  }
  return report;
}

async function importStockCsv(db: AppDatabase, rows: Record<string, string>[]): Promise<ImportReport> {
  const report: ImportReport = { created: 0, updated: 0, skipped: 0, notes: [] };
  for (const row of rows) {
    const mpn = row.manufacturer_part_number;
    const locationName = row.location;
    const quantity = row.quantity;
    if (!mpn || !locationName || !quantity) {
      throw new AppError("Stock CSV rows need manufacturer_part_number, location, and quantity.");
    }
    const component = await findComponentByMpn(db, mpn);
    if (!component) throw new AppError(`No component uses manufacturer part number ${mpn}.`);
    await ensureLocation(db, locationName, null, "", report);
    const location = await findLocationByPath(db, locationName);
    if (!location) throw new AppError(`Location ${locationName} could not be created.`);
    await applyStockMovement(db, {
      kind: "receive",
      componentId: String(component.id),
      toLocationId: String(location.id),
      quantity,
      note: "Imported receipt",
    });
    report.created += 1;
  }
  return report;
}

async function ensureCategory(db: AppDatabase, name: string, description: string, report: ImportReport) {
  const existing = (await listCategories(db)).find((category) => category.name.toLowerCase() === name.toLowerCase());
  if (existing) return existing;
  const created = await createCategory(db, name, description);
  report.created += 1;
  return created;
}

type CsvComponent = {
  manufacturer: string;
  manufacturerPartNumber: string;
  name: string;
  description: string;
  datasheetUrl: string | null;
  categoryName: string | null;
  lifecycle: "active" | "archived";
  attributes: Record<string, string | number | boolean>;
};

async function upsertComponent(db: AppDatabase, component: CsvComponent, report: ImportReport) {
  const categories = await listCategories(db);
  const categoryId = component.categoryName
    ? categories.find((category) => category.name.toLowerCase() === component.categoryName!.toLowerCase())?.id ?? null
    : null;
  const existing = component.manufacturerPartNumber ? await findComponentByMpn(db, component.manufacturerPartNumber) : null;
  const saved = existing
    ? await updateComponent(db, existing.id, {
        categoryId: categoryId ? String(categoryId) : "",
        manufacturer: component.manufacturer,
        manufacturerPartNumber: component.manufacturerPartNumber,
        name: component.name,
        description: component.description,
        datasheetUrl: component.datasheetUrl ?? "",
        lifecycle: component.lifecycle,
        version: String(existing.version),
      })
    : await createComponent(db, {
        categoryId: categoryId ? String(categoryId) : "",
        manufacturer: component.manufacturer,
        manufacturerPartNumber: component.manufacturerPartNumber,
        name: component.name,
        description: component.description,
        datasheetUrl: component.datasheetUrl ?? "",
        lifecycle: component.lifecycle,
      });
  if (!saved) throw new AppError(`Could not save ${component.name}.`);
  if (existing) report.updated += 1;
  else report.created += 1;
  const definitions = await listAttributeDefinitions(db, "component");
  const entries = Object.entries(component.attributes).map(([code, value]) => {
    const definition = definitions.find((item) => item.code === code);
    if (!definition) throw new AppError(`Unknown specification ${code} on ${component.name}.`);
    return { definitionId: definition.id, value: String(value) };
  });
  if (entries.length) await saveComponentAttributes(db, saved.id, saved.version, entries);
  return saved;
}

async function ensureLocation(db: AppDatabase, name: string, parentPath: string | null, description: string, report: ImportReport) {
  const parent = parentPath ? await findLocationByPath(db, parentPath) : null;
  if (parentPath && !parent) throw new AppError(`Parent location ${parentPath} does not exist.`);
  const locations = await listLocations(db);
  const existing = locations.find((location) => location.name === name && (location.parentId ?? null) === (parent?.id ?? null));
  if (existing) return existing;
  const created = await createLocation(db, { name, description, parentId: parent ? String(parent.id) : "" });
  report.created += 1;
  return created;
}

async function findLocationByPath(db: AppDatabase, pathValue: string) {
  const locations = await listLocations(db);
  return locations.find((location) => locationPath(locations, location.id) === pathValue) ?? null;
}

async function findComponentByMpn(db: AppDatabase, mpn: string) {
  const rows = await db.select().from(components);
  return rows.find((component) => component.manufacturerPartNumber.toLowerCase() === mpn.toLowerCase()) ?? null;
}

export function describeReport(report: ImportReport) {
  const summary = `Created ${report.created}, updated ${report.updated}, kept ${report.skipped} existing historical or duplicate records.`;
  return [summary, ...report.notes].join(" ");
}
