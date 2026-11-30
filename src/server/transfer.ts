import { z } from "zod";
import { asc, eq } from "drizzle-orm";
import type { AppDatabase } from "@/db/client";
import {
  batteries,
  batteryModels,
  batteryTests,
  bomLines,
  componentAttributeValues,
  components,
  projects,
  stockLots,
} from "@/db/schema";
import { AppError } from "./errors";
import {
  createAttributeDefinition,
  createCategory,
  createComponent,
  listAttributeDefinitions,
  listCategories,
  saveComponentAttributes,
  updateComponent,
} from "./catalog";
import { applyStockMovement, createLocation, listLocations, locationPath } from "./inventory";
import { recordBatteryTest, saveBattery, saveBatteryModel } from "./batteries";
import { saveBomLine, saveProject } from "./projects";

const snapshotSchema = z.object({
  format: z.enum(["veltrium", "parts-storage"]),
  version: z.literal(1),
  categories: z.array(z.object({ name: z.string(), description: z.string().optional().default("") })).default([]),
  attributeDefinitions: z
    .array(
      z.object({
        code: z.string(),
        label: z.string(),
        dataType: z.enum(["number", "text", "boolean", "enum"]),
        unit: z.string().nullable().optional(),
        categoryName: z.string().nullable().optional(),
        subject: z.enum(["component", "battery_model"]).default("component"),
        options: z.array(z.string()).default([]),
      }),
    )
    .default([]),
  components: z
    .array(
      z.object({
        manufacturer: z.string().optional().default(""),
        manufacturerPartNumber: z.string().optional().default(""),
        name: z.string(),
        description: z.string().optional().default(""),
        datasheetUrl: z.string().nullable().optional(),
        categoryName: z.string().nullable().optional(),
        lifecycle: z.enum(["active", "archived"]).default("active"),
        attributes: z.record(z.union([z.string(), z.number(), z.boolean()])).default({}),
      }),
    )
    .default([]),
  locations: z
    .array(
      z.object({
        name: z.string(),
        parentPath: z.string().nullable().optional(),
        description: z.string().optional().default(""),
      }),
    )
    .default([]),
  stockReceipts: z
    .array(
      z.object({
        manufacturerPartNumber: z.string(),
        locationPath: z.string(),
        quantity: z.string(),
        note: z.string().optional().default(""),
      }),
    )
    .default([]),
  batteryModels: z
    .array(
      z.object({
        manufacturer: z.string().optional().default(""),
        model: z.string(),
        chemistry: z.string().optional().default(""),
        formFactor: z.string().optional().default(""),
        nominalVoltageV: z.string().nullable().optional(),
        nominalCapacityMah: z.string().nullable().optional(),
        notes: z.string().optional().default(""),
        lifecycle: z.enum(["active", "archived"]).default("active"),
      }),
    )
    .default([]),
  batteries: z
    .array(
      z.object({
        code: z.string(),
        manufacturer: z.string().optional().default(""),
        model: z.string(),
        status: z.enum(["stored", "in_service", "retired"]).default("stored"),
        locationPath: z.string().nullable().optional(),
        acquiredOn: z.string().nullable().optional(),
        notes: z.string().optional().default(""),
      }),
    )
    .default([]),
  batteryTests: z
    .array(
      z.object({
        batteryCode: z.string(),
        testedAt: z.string(),
        kind: z.enum(["voltage", "internal_resistance", "capacity", "custom"]),
        voltageV: z.string().nullable().optional(),
        internalResistanceMohm: z.string().nullable().optional(),
        capacityMah: z.string().nullable().optional(),
        customLabel: z.string().nullable().optional(),
        customValue: z.string().nullable().optional(),
        customUnit: z.string().nullable().optional(),
        notes: z.string().optional().default(""),
      }),
    )
    .default([]),
  projects: z
    .array(
      z.object({
        name: z.string(),
        summary: z.string().optional().default(""),
        notes: z.string().optional().default(""),
        status: z.enum(["planning", "active", "completed", "archived"]).default("planning"),
        startedOn: z.string().nullable().optional(),
        dueOn: z.string().nullable().optional(),
        lines: z
          .array(
            z.object({
              manufacturerPartNumber: z.string(),
              quantityRequired: z.string(),
              referenceDesignators: z.string().optional().default(""),
              partValue: z.string().optional().default(""),
              footprint: z.string().optional().default(""),
              notes: z.string().optional().default(""),
              optional: z.boolean().optional().default(false),
            }),
          )
          .default([]),
      }),
    )
    .default([]),
});

export type Snapshot = z.infer<typeof snapshotSchema>;

export type ImportReport = {
  created: number;
  updated: number;
  skipped: number;
  notes: string[];
};

export async function buildSnapshot(db: AppDatabase): Promise<Snapshot> {
  const categories = await listCategories(db);
  const categoryName = new Map(categories.map((category) => [category.id, category.name]));
  const definitions = await listAttributeDefinitions(db);
  const allComponents = await db.select().from(components).orderBy(asc(components.name));
  const definitionById = new Map(definitions.map((definition) => [definition.id, definition]));
  const attributeRows = await db.select().from(componentAttributeValues);
  const attributesByComponent = new Map<number, Record<string, string | number | boolean>>();
  for (const row of attributeRows) {
    const definition = definitionById.get(row.attributeDefinitionId);
    if (!definition) continue;
    const bucket = attributesByComponent.get(row.componentId) ?? {};
    bucket[definition.code] =
      definition.dataType === "number"
        ? row.valueNumber ?? ""
        : definition.dataType === "boolean"
          ? Boolean(row.valueBoolean)
          : row.valueText ?? "";
    attributesByComponent.set(row.componentId, bucket);
  }

  const locations = await listLocations(db);
  const models = await db.select().from(batteryModels).orderBy(asc(batteryModels.model));
  const cells = await db.select().from(batteries).orderBy(asc(batteries.code));
  const tests = await db.select().from(batteryTests).orderBy(asc(batteryTests.id));
  const projectRows = await db.select().from(projects).orderBy(asc(projects.name));
  const lineRows = await db.select().from(bomLines);
  const componentById = new Map(allComponents.map((component) => [component.id, component]));
  const cellById = new Map(cells.map((cell) => [cell.id, cell]));
  const modelById = new Map(models.map((model) => [model.id, model]));

  return {
    format: "veltrium",
    version: 1,
    categories: categories.map((category) => ({ name: category.name, description: category.description })),
    attributeDefinitions: definitions.map((definition) => ({
      code: definition.code,
      label: definition.label,
      dataType: definition.dataType as Snapshot["attributeDefinitions"][number]["dataType"],
      unit: definition.unit,
      categoryName: definition.categoryId ? categoryName.get(definition.categoryId) ?? null : null,
      subject: definition.subject as "component" | "battery_model",
      options: definition.options.map((option) => option.value),
    })),
    components: allComponents.map((component) => ({
      manufacturer: component.manufacturer,
      manufacturerPartNumber: component.manufacturerPartNumber,
      name: component.name,
      description: component.description,
      datasheetUrl: component.datasheetUrl,
      categoryName: component.categoryId ? categoryName.get(component.categoryId) ?? null : null,
      lifecycle: component.lifecycle as "active" | "archived",
      attributes: attributesByComponent.get(component.id) ?? {},
    })),
    locations: locations.map((location) => ({
      name: location.name,
      parentPath: location.parentId ? locationPath(locations, location.parentId) : null,
      description: location.description,
    })),
    stockReceipts: (await db.select().from(stockLots))
      .filter((lot) => Number(lot.quantity) > 0)
      .map((lot) => ({
        manufacturerPartNumber: componentById.get(lot.componentId)?.manufacturerPartNumber ?? "",
        locationPath: locationPath(locations, lot.locationId),
        quantity: lot.quantity,
        note: "Snapshot on-hand balance",
      })),
    batteryModels: models.map((model) => ({
      manufacturer: model.manufacturer,
      model: model.model,
      chemistry: model.chemistry,
      formFactor: model.formFactor,
      nominalVoltageV: model.nominalVoltageV,
      nominalCapacityMah: model.nominalCapacityMah,
      notes: model.notes,
      lifecycle: model.lifecycle as "active" | "archived",
    })),
    batteries: cells.map((cell) => {
      const model = modelById.get(cell.batteryModelId);
      return {
        code: cell.code,
        manufacturer: model?.manufacturer ?? "",
        model: model?.model ?? "",
        status: cell.status as "stored" | "in_service" | "retired",
        locationPath: cell.locationId ? locationPath(locations, cell.locationId) : null,
        acquiredOn: cell.acquiredOn,
        notes: cell.notes,
      };
    }),
    batteryTests: tests.map((test) => ({
      batteryCode: cellById.get(test.batteryId)?.code ?? "",
      testedAt: test.testedAt.toISOString(),
      kind: test.kind as Snapshot["batteryTests"][number]["kind"],
      voltageV: test.voltageV,
      internalResistanceMohm: test.internalResistanceMohm,
      capacityMah: test.capacityMah,
      customLabel: test.customLabel,
      customValue: test.customValue,
      customUnit: test.customUnit,
      notes: test.notes,
    })),
    projects: projectRows.map((project) => ({
      name: project.name,
      summary: project.summary,
      notes: project.notes,
      status: project.status as Snapshot["projects"][number]["status"],
      startedOn: project.startedOn,
      dueOn: project.dueOn,
      lines: lineRows
        .filter((line) => line.projectId === project.id)
        .map((line) => ({
          manufacturerPartNumber: componentById.get(line.componentId)?.manufacturerPartNumber ?? "",
          quantityRequired: line.quantityRequired,
          referenceDesignators: line.referenceDesignators,
          partValue: line.partValue,
          footprint: line.footprint,
          notes: line.notes,
          optional: line.optional,
        })),
    })),
  };
}

export function snapshotToJson(snapshot: Snapshot) {
  return JSON.stringify(snapshot, null, 2);
}

export async function componentsToCsv(db: AppDatabase) {
  const snapshot = await buildSnapshot(db);
  const lines = ["category,manufacturer,manufacturer_part_number,name,description,datasheet_url,lifecycle"];
  for (const component of snapshot.components) {
    lines.push(
      [
        component.categoryName ?? "",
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
      [
        byId.get(lot.componentId)?.manufacturerPartNumber ?? "",
        locationPath(locations, lot.locationId),
        lot.quantity,
        lot.minimumQuantity,
      ]
        .map(csvCell)
        .join(","),
    );
  }
  return lines.join("\n");
}

export async function batteriesToCsv(db: AppDatabase) {
  const snapshot = await buildSnapshot(db);
  const lines = ["code,manufacturer,model,status,location,acquired_on,notes"];
  for (const cell of snapshot.batteries) {
    lines.push(
      [cell.code, cell.manufacturer, cell.model, cell.status, cell.locationPath ?? "", cell.acquiredOn ?? "", cell.notes]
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
  const snapshot = await buildSnapshot(db);
  const lines = ["project,status,manufacturer_part_number,quantity_required,reference_designators,notes"];
  for (const project of snapshot.projects) {
    if (project.lines.length === 0) {
      lines.push([project.name, project.status, "", "", "", project.summary].map(csvCell).join(","));
    }
    for (const line of project.lines) {
      lines.push(
        [project.name, project.status, line.manufacturerPartNumber, line.quantityRequired, line.referenceDesignators, line.notes]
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
  const lines = text
    .split(/\r?\n/)
    .filter((line) => line.trim() && !line.trim().startsWith("#"));
  if (lines.length < 2) throw new AppError("The CSV file needs a header row and at least one data row.");
  const headers = splitCsvLine(lines[0]).map((header) => header.trim());
  return lines.slice(1).map((line, index) => {
    const cells = splitCsvLine(line);
    if (cells.every((cell) => cell.trim() === "")) return null;
    const row: Record<string, string> = {};
    headers.forEach((header, cellIndex) => {
      row[header] = (cells[cellIndex] ?? "").trim();
    });
    if (!headers.some((header) => row[header])) {
      throw new AppError(`Row ${index + 2} is empty.`);
    }
    return row;
  }).filter((row): row is Record<string, string> => row !== null);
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

export function parseSnapshot(text: string): Snapshot {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new AppError("The snapshot is not valid JSON.");
  }
  const parsed = snapshotSchema.safeParse(raw);
  if (!parsed.success) {
    throw new AppError("The snapshot does not match the Veltrium version 1 format.");
  }
  return parsed.data;
}

export async function importRecords(db: AppDatabase, kind: "snapshot" | "components" | "stock", text: string) {
  return db.transaction(async (tx) => executeImport(tx as unknown as AppDatabase, kind, text));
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
  if (text.length > 2_000_000) throw new AppError("The file is larger than 2 MB.");
  if (kind === "snapshot") return importSnapshot(db, parseSnapshot(text));
  const rows = parseCsv(text);
  if (kind === "components") return importComponentCsv(db, rows);
  return importStockCsv(db, rows);
}

async function importSnapshot(db: AppDatabase, snapshot: Snapshot): Promise<ImportReport> {
  const report: ImportReport = { created: 0, updated: 0, skipped: 0, notes: [] };
  {
    const database = db;
    for (const category of snapshot.categories) {
      await ensureCategory(database, category.name, category.description, report);
    }
    for (const definition of snapshot.attributeDefinitions) {
      const existing = (await listAttributeDefinitions(database)).find((item) => item.code === definition.code);
      if (existing) {
        if (existing.dataType !== definition.dataType) {
          throw new AppError(`Specification ${definition.code} already exists with a different data type. Nothing was imported.`);
        }
        report.skipped += 1;
        report.notes.push(`Kept existing specification ${definition.code}.`);
        continue;
      }
      const categories = await listCategories(database);
      await createAttributeDefinition(database, {
        code: definition.code,
        label: definition.label,
        dataType: definition.dataType,
        unit: definition.unit ?? "",
        categoryId: definition.categoryName
          ? String(categories.find((category) => category.name === definition.categoryName)?.id ?? "")
          : "",
        subject: definition.subject,
        options: definition.options.join(","),
      });
      report.created += 1;
    }

    for (const component of snapshot.components) {
      await upsertComponent(database, component, report);
    }

    for (const location of parentFirst(snapshot.locations)) {
      await ensureLocation(database, location.name, location.parentPath ?? null, location.description, report);
    }

    for (const receipt of snapshot.stockReceipts) {
      if (!receipt.manufacturerPartNumber) {
        report.skipped += 1;
        report.notes.push("Skipped a stock receipt with no manufacturer part number.");
        continue;
      }
      const component = await findComponentByMpn(database, receipt.manufacturerPartNumber);
      const location = await findLocationByPath(database, receipt.locationPath);
      if (!component || !location) {
        throw new AppError(`Could not receive ${receipt.manufacturerPartNumber} into ${receipt.locationPath}.`);
      }
      await applyStockMovement(database, {
        kind: "receive",
        componentId: String(component.id),
        toLocationId: String(location.id),
        quantity: receipt.quantity,
        note: receipt.note || "Imported receipt",
      });
      report.created += 1;
    }

    for (const model of snapshot.batteryModels) {
      await upsertBatteryModel(database, model, report);
    }
    for (const cell of snapshot.batteries) {
      await upsertBattery(database, cell, report);
    }
    for (const test of snapshot.batteryTests) {
      await insertTestIfNew(database, test, report);
    }
    for (const project of snapshot.projects) {
      await upsertProject(database, project, report);
    }
  }
  return report;
}

async function importComponentCsv(db: AppDatabase, rows: Record<string, string>[]): Promise<ImportReport> {
  const report: ImportReport = { created: 0, updated: 0, skipped: 0, notes: [] };
  {
    const database = db;
    for (const row of rows) {
      const name = row.name || row.manufacturer_part_number;
      if (!name) throw new AppError("Each component row needs a name or manufacturer_part_number.");
      if (row.category) await ensureCategory(database, row.category, "", report);
      await upsertComponent(
        database,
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
  }
  return report;
}

async function importStockCsv(db: AppDatabase, rows: Record<string, string>[]): Promise<ImportReport> {
  const report: ImportReport = { created: 0, updated: 0, skipped: 0, notes: [] };
  {
    const database = db;
    for (const row of rows) {
      const mpn = row.manufacturer_part_number;
      const locationName = row.location;
      const quantity = row.quantity;
      if (!mpn || !locationName || !quantity) {
        throw new AppError("Stock CSV rows need manufacturer_part_number, location, and quantity.");
      }
      const component = await findComponentByMpn(database, mpn);
      if (!component) throw new AppError(`No component uses manufacturer part number ${mpn}.`);
      await ensureLocation(database, locationName, null, "", report);
      const location = await findLocationByPath(database, locationName);
      if (!location) throw new AppError(`Location ${locationName} could not be created.`);
      await applyStockMovement(database, {
        kind: "receive",
        componentId: String(component.id),
        toLocationId: String(location.id),
        quantity,
        note: "Imported receipt",
      });
      report.created += 1;
    }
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

async function upsertComponent(
  db: AppDatabase,
  component: Snapshot["components"][number],
  report: ImportReport,
) {
  const categories = await listCategories(db);
  const categoryId = component.categoryName
    ? categories.find((category) => category.name.toLowerCase() === component.categoryName!.toLowerCase())?.id ?? null
    : null;
  const existing = component.manufacturerPartNumber
    ? await findComponentByMpn(db, component.manufacturerPartNumber)
    : null;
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
  if (entries.length) {
    const current = existing ? saved : saved;
    await saveComponentAttributes(db, current.id, current.version, entries);
  }
  return saved;
}

async function ensureLocation(db: AppDatabase, name: string, parentPath: string | null, description: string, report: ImportReport) {
  const parent = parentPath ? await findLocationByPath(db, parentPath) : null;
  if (parentPath && !parent) throw new AppError(`Parent location ${parentPath} does not exist.`);
  const locations = await listLocations(db);
  const existing = locations.find((location) => location.name === name && (location.parentId ?? null) === (parent?.id ?? null));
  if (existing) return existing;
  const created = await createLocation(db, {
    name,
    description,
    parentId: parent ? String(parent.id) : "",
  });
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

function parentFirst(locations: Snapshot["locations"]) {
  return [...locations].sort((left, right) => (left.parentPath ? 1 : 0) - (right.parentPath ? 1 : 0));
}

async function upsertBatteryModel(db: AppDatabase, model: Snapshot["batteryModels"][number], report: ImportReport) {
  const existing = (await db.select().from(batteryModels)).find(
    (item) => item.manufacturer.toLowerCase() === model.manufacturer.toLowerCase() && item.model.toLowerCase() === model.model.toLowerCase(),
  );
  const saved = await saveBatteryModel(db, existing?.id ?? null, {
    ...model,
    nominalVoltageV: model.nominalVoltageV ?? "",
    nominalCapacityMah: model.nominalCapacityMah ?? "",
    version: existing ? String(existing.version) : undefined,
  });
  if (existing) report.updated += 1;
  else report.created += 1;
  return saved;
}

async function upsertBattery(db: AppDatabase, cell: Snapshot["batteries"][number], report: ImportReport) {
  const models = await db.select().from(batteryModels);
  const model = models.find(
    (item) => item.model.toLowerCase() === cell.model.toLowerCase() && item.manufacturer.toLowerCase() === cell.manufacturer.toLowerCase(),
  );
  if (!model) throw new AppError(`Battery model ${cell.manufacturer} ${cell.model} is missing.`);
  const location = cell.locationPath ? await findLocationByPath(db, cell.locationPath) : null;
  const existing = (await db.select().from(batteries)).find((item) => item.code.toLowerCase() === cell.code.toLowerCase());
  await saveBattery(db, existing?.id ?? null, {
    batteryModelId: String(model.id),
    locationId: location ? String(location.id) : "",
    code: cell.code,
    status: cell.status,
    acquiredOn: cell.acquiredOn ?? "",
    notes: cell.notes,
    version: existing ? String(existing.version) : undefined,
  });
  if (existing) report.updated += 1;
  else report.created += 1;
}

async function insertTestIfNew(db: AppDatabase, test: Snapshot["batteryTests"][number], report: ImportReport) {
  const cell = (await db.select().from(batteries)).find((item) => item.code.toLowerCase() === test.batteryCode.toLowerCase());
  if (!cell) throw new AppError(`Battery ${test.batteryCode} is missing, so its test was not imported.`);
  const existing = await db.select().from(batteryTests).where(eq(batteryTests.batteryId, cell.id));
  const testedAt = new Date(test.testedAt).getTime();
  const match = existing.find((item) => item.kind === test.kind && item.testedAt.getTime() === testedAt);
  if (match) {
    report.skipped += 1;
    report.notes.push(`Kept the existing ${test.kind} test for ${test.batteryCode} at ${test.testedAt}.`);
    return;
  }
  await recordBatteryTest(db, {
    batteryId: String(cell.id),
    testedAt: test.testedAt,
    kind: test.kind,
    voltageV: test.voltageV ?? "",
    internalResistanceMohm: test.internalResistanceMohm ?? "",
    capacityMah: test.capacityMah ?? "",
    customLabel: test.customLabel ?? "",
    customValue: test.customValue ?? "",
    customUnit: test.customUnit ?? "",
    notes: test.notes,
  });
  report.created += 1;
}

async function upsertProject(db: AppDatabase, project: Snapshot["projects"][number], report: ImportReport) {
  const existing = (await db.select().from(projects)).find((item) => item.name.toLowerCase() === project.name.toLowerCase());
  const saved = await saveProject(db, existing?.id ?? null, {
    name: project.name,
    summary: project.summary,
    notes: project.notes,
    status: project.status,
    startedOn: project.startedOn ?? "",
    dueOn: project.dueOn ?? "",
    version: existing ? String(existing.version) : undefined,
  });
  if (!saved) throw new AppError(`Could not save project ${project.name}.`);
  if (existing) report.updated += 1;
  else report.created += 1;
  const allComponents = await db.select().from(components);
  for (const line of project.lines) {
    const component = allComponents.find(
      (item) => item.manufacturerPartNumber.toLowerCase() === line.manufacturerPartNumber.toLowerCase(),
    );
    if (!component) throw new AppError(`Project ${project.name} references missing part ${line.manufacturerPartNumber}.`);
    const currentLines = await db.select().from(bomLines).where(eq(bomLines.projectId, saved.id));
    const current = currentLines.find((item) => item.componentId === component.id);
    await saveBomLine(db, current?.id ?? null, {
      projectId: String(saved.id),
      componentId: String(component.id),
      quantityRequired: line.quantityRequired,
      referenceDesignators: line.referenceDesignators,
      partValue: line.partValue,
      footprint: line.footprint,
      notes: line.notes,
      optional: line.optional ? "yes" : "",
      version: current ? String(current.version) : undefined,
    });
  }
}

export function describeReport(report: ImportReport) {
  const summary = `Created ${report.created}, updated ${report.updated}, kept ${report.skipped} existing historical or duplicate records.`;
  return [summary, ...report.notes].join(" ");
}
