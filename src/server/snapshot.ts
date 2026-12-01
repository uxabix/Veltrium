import { z } from "zod";
import { asc, sql } from "drizzle-orm";
import type { AppDatabase } from "@/db/client";
import {
  attributeDefinitions,
  attributeEnumOptions,
  batteries,
  batteryChemistries,
  batteryModelAttributeValues,
  batteryModels,
  batteryPacks,
  batteryPhotos,
  batteryTestInstruments,
  batteryTests,
  bomLines,
  componentAttributeValues,
  componentCategories,
  components,
  instrumentImages,
  packageImages,
  packageProfiles,
  physicalItems,
  projectImages,
  projectMaterialEvents,
  projectReservations,
  projects,
  stockLots,
  stockMovements,
  storageLocations,
  testInstruments,
} from "@/db/schema";
import { AppError } from "./errors";

const ref = z.string().min(1);
const optionalRef = z.string().nullable().optional().default(null);
const text = z.string().optional().default("");
const nullableText = z.string().nullable().optional().default(null);
const scalar = z.union([z.string(), z.number(), z.boolean()]);

const snapshotSchema = z.object({
  format: z.enum(["veltrium", "parts-storage"]),
  version: z.literal(2),
  exportedAt: z.string(),
  categories: z.array(z.object({ ref, parentRef: optionalRef, name: z.string(), description: text })).default([]),
  attributeDefinitions: z
    .array(
      z.object({
        ref,
        code: z.string(),
        label: z.string(),
        dataType: z.enum(["number", "text", "boolean", "enum"]),
        unit: nullableText,
        categoryRef: optionalRef,
        subject: z.enum(["component", "battery_model"]).default("component"),
        options: z.array(z.object({ value: z.string(), sortOrder: z.number().int().optional().default(0) })).default([]),
      }),
    )
    .default([]),
  components: z
    .array(
      z.object({
        ref,
        categoryRef: optionalRef,
        manufacturer: text,
        manufacturerPartNumber: text,
        name: z.string(),
        description: text,
        datasheetUrl: nullableText,
        imageUrl: nullableText,
        notes: text,
        supplierName: text,
        supplierUrl: nullableText,
        supplierPartNumber: text,
        lifecycle: z.enum(["active", "archived"]).default("active"),
        ownerSubject: nullableText,
        attributes: z.array(z.object({ code: z.string(), value: scalar })).default([]),
      }),
    )
    .default([]),
  locations: z.array(z.object({ ref, parentRef: optionalRef, name: z.string(), description: text })).default([]),
  stockLots: z
    .array(
      z.object({
        componentRef: ref,
        locationRef: ref,
        quantity: z.string(),
        minimumQuantity: z.string().optional().default("0"),
        unit: z.string().optional().default("pcs"),
      }),
    )
    .default([]),
  stockMovements: z
    .array(
      z.object({
        ref,
        kind: z.enum(["receive", "consume", "move", "adjust"]),
        componentRef: ref,
        fromLocationRef: optionalRef,
        toLocationRef: optionalRef,
        quantity: z.string(),
        unit: z.string().optional().default("pcs"),
        note: text,
        createdAt: z.string(),
      }),
    )
    .default([]),
  physicalItems: z
    .array(
      z.object({
        componentRef: optionalRef,
        locationRef: optionalRef,
        label: z.string(),
        serialNumber: nullableText,
        notes: text,
        lifecycle: z.string().optional().default("active"),
      }),
    )
    .default([]),
  batteryModels: z
    .array(
      z.object({
        ref,
        manufacturer: text,
        model: z.string(),
        chemistry: text,
        formFactor: text,
        nominalVoltageV: nullableText,
        nominalCapacityMah: nullableText,
        maxChargeVoltageV: nullableText,
        cutoffVoltageV: nullableText,
        maxChargeCurrentA: nullableText,
        maxDischargeCurrentA: nullableText,
        notes: text,
        lifecycle: z.enum(["active", "archived"]).default("active"),
        attributes: z.array(z.object({ code: z.string(), value: scalar })).default([]),
      }),
    )
    .default([]),
  batteryPacks: z.array(z.object({ ref, name: z.string(), notes: text })).default([]),
  batteries: z
    .array(
      z.object({
        ref,
        modelRef: ref,
        locationRef: optionalRef,
        packRef: optionalRef,
        code: z.string(),
        status: z.enum(["stored", "in_service", "retired"]).default("stored"),
        acquiredOn: nullableText,
        source: text,
        photoUrl: nullableText,
        packGroup: text,
        baselineTestRef: optionalRef,
        notes: text,
        ownerSubject: nullableText,
      }),
    )
    .default([]),
  batteryPhotos: z.array(z.object({ batteryRef: ref, url: z.string(), caption: text, createdAt: z.string().nullable().optional() })).default([]),
  batteryChemistries: z.array(z.object({ name: z.string(), notes: text })).default([]),
  packageProfiles: z
    .array(
      z.object({
        ref,
        name: z.string(),
        kind: z.enum(["component", "battery"]),
        dimensions: text,
        notes: text,
        images: z.array(z.object({ url: z.string(), caption: text, createdAt: z.string().nullable().optional() })).default([]),
      }),
    )
    .default([]),
  instruments: z
    .array(
      z.object({
        ref,
        name: z.string(),
        notes: text,
        images: z.array(z.object({ url: z.string(), caption: text, createdAt: z.string().nullable().optional() })).default([]),
      }),
    )
    .default([]),
  batteryTests: z
    .array(
      z.object({
        ref,
        batteryRef: ref,
        testedAt: z.string(),
        kind: z.enum(["voltage", "internal_resistance", "capacity", "custom"]),
        voltageV: nullableText,
        internalResistanceMohm: nullableText,
        capacityMah: nullableText,
        customLabel: nullableText,
        customValue: nullableText,
        customUnit: nullableText,
        equipment: text,
        method: text,
        conditions: text,
        temperatureC: nullableText,
        energyWh: nullableText,
        dischargeCurrentA: nullableText,
        startingVoltageV: nullableText,
        cutoffVoltageV: nullableText,
        durationMinutes: nullableText,
        attachmentUrl: nullableText,
        attachmentCsv: text,
        notes: text,
        voided: z.boolean().optional().default(false),
        voidReason: nullableText,
        recordedAt: z.string().nullable().optional(),
        instrumentRefs: z.array(ref).default([]),
      }),
    )
    .default([]),
  projects: z
    .array(
      z.object({
        ref,
        name: z.string(),
        summary: text,
        notes: text,
        status: z.enum(["planning", "active", "completed", "archived"]).default("planning"),
        startedOn: nullableText,
        dueOn: nullableText,
        ownerSubject: nullableText,
        images: z.array(z.object({ url: z.string(), caption: text, createdAt: z.string().nullable().optional() })).default([]),
        lines: z
          .array(
            z.object({
              ref,
              componentRef: ref,
              quantityRequired: z.string(),
              referenceDesignators: text,
              partValue: text,
              footprint: text,
              notes: text,
              optional: z.boolean().optional().default(false),
            }),
          )
          .default([]),
      }),
    )
    .default([]),
  reservations: z.array(z.object({ projectRef: ref, componentRef: ref, quantity: z.string() })).default([]),
  materialEvents: z
    .array(
      z.object({
        projectRef: ref,
        componentRef: ref,
        bomLineRef: optionalRef,
        kind: z.enum(["allocate", "release", "consume"]),
        quantity: z.string(),
        locationRef: optionalRef,
        stockMovementRef: optionalRef,
        note: text,
        createdAt: z.string(),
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

function when(value: string | null | undefined) {
  return value ? new Date(value) : new Date();
}

function blank(value: string | null | undefined) {
  return value && value.trim() !== "" ? value : null;
}

export async function buildSnapshot(db: AppDatabase): Promise<Snapshot> {
  const categories = await db.select().from(componentCategories).orderBy(asc(componentCategories.id));
  const definitions = await db.select().from(attributeDefinitions).orderBy(asc(attributeDefinitions.id));
  const options = await db.select().from(attributeEnumOptions).orderBy(asc(attributeEnumOptions.sortOrder));
  const componentRows = await db.select().from(components).orderBy(asc(components.id));
  const componentValues = await db.select().from(componentAttributeValues);
  const locations = await db.select().from(storageLocations).orderBy(asc(storageLocations.id));
  const lots = await db.select().from(stockLots).orderBy(asc(stockLots.id));
  const movements = await db.select().from(stockMovements).orderBy(asc(stockMovements.id));
  const items = await db.select().from(physicalItems).orderBy(asc(physicalItems.id));
  const models = await db.select().from(batteryModels).orderBy(asc(batteryModels.id));
  const modelValues = await db.select().from(batteryModelAttributeValues);
  const packs = await db.select().from(batteryPacks).orderBy(asc(batteryPacks.id));
  const cells = await db.select().from(batteries).orderBy(asc(batteries.id));
  const photos = await db.select().from(batteryPhotos).orderBy(asc(batteryPhotos.id));
  const chemistries = await db.select().from(batteryChemistries).orderBy(asc(batteryChemistries.id));
  const packages = await db.select().from(packageProfiles).orderBy(asc(packageProfiles.id));
  const packagePics = await db.select().from(packageImages).orderBy(asc(packageImages.id));
  const instruments = await db.select().from(testInstruments).orderBy(asc(testInstruments.id));
  const instrumentPics = await db.select().from(instrumentImages).orderBy(asc(instrumentImages.id));
  const tests = await db.select().from(batteryTests).orderBy(asc(batteryTests.id));
  const testLinks = await db.select().from(batteryTestInstruments);
  const projectRows = await db.select().from(projects).orderBy(asc(projects.id));
  const projectPics = await db.select().from(projectImages).orderBy(asc(projectImages.id));
  const lines = await db.select().from(bomLines).orderBy(asc(bomLines.id));
  const reservations = await db.select().from(projectReservations).orderBy(asc(projectReservations.id));
  const events = await db.select().from(projectMaterialEvents).orderBy(asc(projectMaterialEvents.id));

  const definitionById = new Map(definitions.map((row) => [row.id, row]));
  const optionsByDefinition = new Map<number, { value: string; sortOrder: number }[]>();
  for (const option of options) {
    const bucket = optionsByDefinition.get(option.attributeDefinitionId) ?? [];
    bucket.push({ value: option.value, sortOrder: option.sortOrder });
    optionsByDefinition.set(option.attributeDefinitionId, bucket);
  }

  function attributeValue(definitionId: number, row: { valueNumber: string | null; valueText: string | null; valueBoolean: boolean | null }) {
    const definition = definitionById.get(definitionId);
    if (!definition) return null;
    const value = definition.dataType === "number" ? row.valueNumber : definition.dataType === "boolean" ? row.valueBoolean : row.valueText;
    if (value === null || value === undefined || value === "") return null;
    return { code: definition.code, value };
  }

  const componentAttributes = new Map<number, { code: string; value: string | number | boolean }[]>();
  for (const row of componentValues) {
    const value = attributeValue(row.attributeDefinitionId, row);
    if (!value) continue;
    const bucket = componentAttributes.get(row.componentId) ?? [];
    bucket.push(value);
    componentAttributes.set(row.componentId, bucket);
  }
  const modelAttributes = new Map<number, { code: string; value: string | number | boolean }[]>();
  for (const row of modelValues) {
    const value = attributeValue(row.attributeDefinitionId, row);
    if (!value) continue;
    const bucket = modelAttributes.get(row.batteryModelId) ?? [];
    bucket.push(value);
    modelAttributes.set(row.batteryModelId, bucket);
  }
  const instrumentsByTest = new Map<number, string[]>();
  for (const link of testLinks) {
    const bucket = instrumentsByTest.get(link.testId) ?? [];
    bucket.push(`instrument:${link.instrumentId}`);
    instrumentsByTest.set(link.testId, bucket);
  }

  return {
    format: "veltrium",
    version: 2,
    exportedAt: new Date().toISOString(),
    categories: categories.map((row) => ({
      ref: `category:${row.id}`,
      parentRef: row.parentId ? `category:${row.parentId}` : null,
      name: row.name,
      description: row.description,
    })),
    attributeDefinitions: definitions.map((row) => ({
      ref: `attribute:${row.id}`,
      code: row.code,
      label: row.label,
      dataType: row.dataType as Snapshot["attributeDefinitions"][number]["dataType"],
      unit: row.unit,
      categoryRef: row.categoryId ? `category:${row.categoryId}` : null,
      subject: row.subject as "component" | "battery_model",
      options: optionsByDefinition.get(row.id) ?? [],
    })),
    components: componentRows.map((row) => ({
      ref: `component:${row.id}`,
      categoryRef: row.categoryId ? `category:${row.categoryId}` : null,
      manufacturer: row.manufacturer,
      manufacturerPartNumber: row.manufacturerPartNumber,
      name: row.name,
      description: row.description,
      datasheetUrl: row.datasheetUrl,
      imageUrl: row.imageUrl,
      notes: row.notes,
      supplierName: row.supplierName,
      supplierUrl: row.supplierUrl,
      supplierPartNumber: row.supplierPartNumber,
      lifecycle: row.lifecycle as "active" | "archived",
      ownerSubject: row.ownerSubject,
      attributes: componentAttributes.get(row.id) ?? [],
    })),
    locations: locations.map((row) => ({
      ref: `location:${row.id}`,
      parentRef: row.parentId ? `location:${row.parentId}` : null,
      name: row.name,
      description: row.description,
    })),
    stockLots: lots.map((row) => ({
      componentRef: `component:${row.componentId}`,
      locationRef: `location:${row.locationId}`,
      quantity: row.quantity,
      minimumQuantity: row.minimumQuantity,
      unit: row.unit,
    })),
    stockMovements: movements.map((row) => ({
      ref: `movement:${row.id}`,
      kind: row.kind as Snapshot["stockMovements"][number]["kind"],
      componentRef: `component:${row.componentId}`,
      fromLocationRef: row.fromLocationId ? `location:${row.fromLocationId}` : null,
      toLocationRef: row.toLocationId ? `location:${row.toLocationId}` : null,
      quantity: row.quantity,
      unit: row.unit,
      note: row.note,
      createdAt: row.createdAt.toISOString(),
    })),
    physicalItems: items.map((row) => ({
      componentRef: row.componentId ? `component:${row.componentId}` : null,
      locationRef: row.locationId ? `location:${row.locationId}` : null,
      label: row.label,
      serialNumber: row.serialNumber,
      notes: row.notes,
      lifecycle: row.lifecycle,
    })),
    batteryModels: models.map((row) => ({
      ref: `model:${row.id}`,
      manufacturer: row.manufacturer,
      model: row.model,
      chemistry: row.chemistry,
      formFactor: row.formFactor,
      nominalVoltageV: row.nominalVoltageV,
      nominalCapacityMah: row.nominalCapacityMah,
      maxChargeVoltageV: row.maxChargeVoltageV,
      cutoffVoltageV: row.cutoffVoltageV,
      maxChargeCurrentA: row.maxChargeCurrentA,
      maxDischargeCurrentA: row.maxDischargeCurrentA,
      notes: row.notes,
      lifecycle: row.lifecycle as "active" | "archived",
      attributes: modelAttributes.get(row.id) ?? [],
    })),
    batteryPacks: packs.map((row) => ({ ref: `pack:${row.id}`, name: row.name, notes: row.notes })),
    batteries: cells.map((row) => ({
      ref: `cell:${row.id}`,
      modelRef: `model:${row.batteryModelId}`,
      locationRef: row.locationId ? `location:${row.locationId}` : null,
      packRef: row.packId ? `pack:${row.packId}` : null,
      code: row.code,
      status: row.status as "stored" | "in_service" | "retired",
      acquiredOn: row.acquiredOn,
      source: row.source,
      photoUrl: row.photoUrl,
      packGroup: row.packGroup,
      baselineTestRef: row.baselineTestId ? `test:${row.baselineTestId}` : null,
      notes: row.notes,
      ownerSubject: row.ownerSubject,
    })),
    batteryPhotos: photos.map((row) => ({
      batteryRef: `cell:${row.batteryId}`,
      url: row.url,
      caption: row.caption,
      createdAt: row.createdAt.toISOString(),
    })),
    batteryChemistries: chemistries.map((row) => ({ name: row.name, notes: row.notes })),
    packageProfiles: packages.map((row) => ({
      ref: `package:${row.id}`,
      name: row.name,
      kind: row.kind as "component" | "battery",
      dimensions: row.dimensions,
      notes: row.notes,
      images: packagePics
        .filter((image) => image.packageProfileId === row.id)
        .map((image) => ({ url: image.url, caption: image.caption, createdAt: image.createdAt.toISOString() })),
    })),
    instruments: instruments.map((row) => ({
      ref: `instrument:${row.id}`,
      name: row.name,
      notes: row.notes,
      images: instrumentPics
        .filter((image) => image.instrumentId === row.id)
        .map((image) => ({ url: image.url, caption: image.caption, createdAt: image.createdAt.toISOString() })),
    })),
    batteryTests: tests.map((row) => ({
      ref: `test:${row.id}`,
      batteryRef: `cell:${row.batteryId}`,
      testedAt: row.testedAt.toISOString(),
      kind: row.kind as Snapshot["batteryTests"][number]["kind"],
      voltageV: row.voltageV,
      internalResistanceMohm: row.internalResistanceMohm,
      capacityMah: row.capacityMah,
      customLabel: row.customLabel,
      customValue: row.customValue,
      customUnit: row.customUnit,
      equipment: row.equipment,
      method: row.method,
      conditions: row.conditions,
      temperatureC: row.temperatureC,
      energyWh: row.energyWh,
      dischargeCurrentA: row.dischargeCurrentA,
      startingVoltageV: row.startingVoltageV,
      cutoffVoltageV: row.cutoffVoltageV,
      durationMinutes: row.durationMinutes,
      attachmentUrl: row.attachmentUrl,
      attachmentCsv: row.attachmentCsv,
      notes: row.notes,
      voided: row.voided,
      voidReason: row.voidReason,
      recordedAt: row.recordedAt.toISOString(),
      instrumentRefs: instrumentsByTest.get(row.id) ?? [],
    })),
    projects: projectRows.map((row) => ({
      ref: `project:${row.id}`,
      name: row.name,
      summary: row.summary,
      notes: row.notes,
      status: row.status as Snapshot["projects"][number]["status"],
      startedOn: row.startedOn,
      dueOn: row.dueOn,
      ownerSubject: row.ownerSubject,
      images: projectPics
        .filter((image) => image.projectId === row.id)
        .map((image) => ({ url: image.url, caption: image.caption, createdAt: image.createdAt.toISOString() })),
      lines: lines
        .filter((line) => line.projectId === row.id)
        .map((line) => ({
          ref: `line:${line.id}`,
          componentRef: `component:${line.componentId}`,
          quantityRequired: line.quantityRequired,
          referenceDesignators: line.referenceDesignators,
          partValue: line.partValue,
          footprint: line.footprint,
          notes: line.notes,
          optional: line.optional,
        })),
    })),
    reservations: reservations.map((row) => ({
      projectRef: `project:${row.projectId}`,
      componentRef: `component:${row.componentId}`,
      quantity: row.quantity,
    })),
    materialEvents: events.map((row) => ({
      projectRef: `project:${row.projectId}`,
      componentRef: `component:${row.componentId}`,
      bomLineRef: row.bomLineId ? `line:${row.bomLineId}` : null,
      kind: row.kind as Snapshot["materialEvents"][number]["kind"],
      quantity: row.quantity,
      locationRef: row.locationId ? `location:${row.locationId}` : null,
      stockMovementRef: row.stockMovementId ? `movement:${row.stockMovementId}` : null,
      note: row.note,
      createdAt: row.createdAt.toISOString(),
    })),
  };
}

export function snapshotToJson(snapshot: Snapshot) {
  return JSON.stringify(snapshot, null, 2);
}

export function parseSnapshot(text: string): Snapshot {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new AppError("The snapshot is not valid JSON.");
  }
  if (raw && typeof raw === "object" && "version" in raw && (raw as { version?: unknown }).version === 1) {
    throw new AppError("This is a version 1 snapshot. It does not contain the whole lab, so it cannot replace the database. Export a new snapshot from a current copy.");
  }
  const parsed = snapshotSchema.safeParse(raw);
  if (!parsed.success) {
    throw new AppError("The snapshot does not match the Veltrium version 2 format.");
  }
  return parsed.data;
}

function parentsFirst<T extends { ref: string; parentRef: string | null }>(rows: T[], label: string) {
  const pending = [...rows];
  const done = new Set<string>();
  const ordered: T[] = [];
  while (pending.length) {
    const index = pending.findIndex((row) => !row.parentRef || done.has(row.parentRef));
    if (index < 0) throw new AppError(`A ${label} points at a missing parent.`);
    const row = pending.splice(index, 1)[0]!;
    if (done.has(row.ref)) throw new AppError(`Duplicate ${label} reference ${row.ref}.`);
    done.add(row.ref);
    ordered.push(row);
  }
  return ordered;
}

function take<T>(map: Map<string, T>, key: string | null | undefined, label: string) {
  if (!key) return null;
  const value = map.get(key);
  if (value === undefined || value === null) throw new AppError(`Missing ${label} ${key}.`);
  return value;
}

function attributeColumns(dataType: string, value: string | number | boolean) {
  if (dataType === "number") return { valueNumber: String(value), valueText: null, valueBoolean: null };
  if (dataType === "boolean") return { valueNumber: null, valueText: null, valueBoolean: value === true || value === "true" };
  return { valueNumber: null, valueText: String(value), valueBoolean: null };
}

const clearLab = [
  "ALTER TABLE project_material_events DISABLE TRIGGER project_material_events_append_only",
  "ALTER TABLE battery_test_instruments DISABLE TRIGGER battery_test_instruments_append_only",
  "ALTER TABLE battery_tests DISABLE TRIGGER battery_tests_protect",
  "ALTER TABLE stock_movements DISABLE TRIGGER stock_movements_append_only",
  "ALTER TABLE stock_lots DISABLE TRIGGER stock_lots_no_delete",
  "DELETE FROM project_material_events",
  "DELETE FROM project_reservations",
  "DELETE FROM bom_lines",
  "DELETE FROM project_images",
  "DELETE FROM projects",
  "DELETE FROM battery_test_instruments",
  "DELETE FROM battery_tests",
  "DELETE FROM battery_photos",
  "DELETE FROM batteries",
  "DELETE FROM battery_packs",
  "DELETE FROM battery_model_attribute_values",
  "DELETE FROM battery_models",
  "DELETE FROM instrument_images",
  "DELETE FROM test_instruments",
  "DELETE FROM package_images",
  "DELETE FROM package_profiles",
  "DELETE FROM battery_chemistries",
  "DELETE FROM physical_items",
  "DELETE FROM stock_movements",
  "DELETE FROM stock_lots",
  "DELETE FROM storage_locations",
  "DELETE FROM component_attribute_values",
  "DELETE FROM components",
  "DELETE FROM attribute_enum_options",
  "DELETE FROM attribute_definitions",
  "DELETE FROM component_categories",
  "ALTER TABLE project_material_events ENABLE TRIGGER project_material_events_append_only",
  "ALTER TABLE battery_test_instruments ENABLE TRIGGER battery_test_instruments_append_only",
  "ALTER TABLE battery_tests ENABLE TRIGGER battery_tests_protect",
  "ALTER TABLE stock_movements ENABLE TRIGGER stock_movements_append_only",
  "ALTER TABLE stock_lots ENABLE TRIGGER stock_lots_no_delete",
];

export async function importSnapshot(db: AppDatabase, snapshot: Snapshot): Promise<ImportReport> {
  for (const statement of clearLab) {
    await db.execute(sql.raw(statement));
  }

  const categories = new Map<string, number>();
  for (const category of parentsFirst(snapshot.categories, "category")) {
    const [row] = await db
      .insert(componentCategories)
      .values({
        name: category.name,
        description: category.description,
        parentId: take(categories, category.parentRef, "category"),
      })
      .returning({ id: componentCategories.id });
    if (!row) throw new AppError(`Could not restore category ${category.name}.`);
    categories.set(category.ref, row.id);
  }

  const definitionByCode = new Map<string, { id: number; dataType: string }>();
  for (const definition of snapshot.attributeDefinitions) {
    const [row] = await db
      .insert(attributeDefinitions)
      .values({
        code: definition.code,
        label: definition.label,
        dataType: definition.dataType,
        unit: blank(definition.unit),
        categoryId: take(categories, definition.categoryRef, "category"),
        subject: definition.subject,
      })
      .returning({ id: attributeDefinitions.id });
    if (!row) throw new AppError(`Could not restore specification ${definition.code}.`);
    definitionByCode.set(definition.code, { id: row.id, dataType: definition.dataType });
    if (definition.options.length) {
      await db.insert(attributeEnumOptions).values(
        definition.options.map((option, index) => ({
          attributeDefinitionId: row.id,
          value: option.value,
          sortOrder: option.sortOrder ?? index,
        })),
      );
    }
  }

  const componentIds = new Map<string, number>();
  for (const component of snapshot.components) {
    const [row] = await db
      .insert(components)
      .values({
        categoryId: take(categories, component.categoryRef, "category"),
        manufacturer: component.manufacturer,
        manufacturerPartNumber: component.manufacturerPartNumber,
        name: component.name,
        description: component.description,
        datasheetUrl: blank(component.datasheetUrl),
        imageUrl: blank(component.imageUrl),
        notes: component.notes,
        supplierName: component.supplierName,
        supplierUrl: blank(component.supplierUrl),
        supplierPartNumber: component.supplierPartNumber,
        lifecycle: component.lifecycle,
        ownerSubject: blank(component.ownerSubject),
      })
      .returning({ id: components.id });
    if (!row) throw new AppError(`Could not restore component ${component.name}.`);
    componentIds.set(component.ref, row.id);
    if (component.attributes.length) {
      await db.insert(componentAttributeValues).values(
        component.attributes.map((attribute) => {
          const definition = definitionByCode.get(attribute.code);
          if (!definition) throw new AppError(`Unknown specification ${attribute.code} on ${component.name}.`);
          return { componentId: row.id, attributeDefinitionId: definition.id, ...attributeColumns(definition.dataType, attribute.value) };
        }),
      );
    }
  }

  const locations = new Map<string, number>();
  for (const location of parentsFirst(snapshot.locations, "location")) {
    const [row] = await db
      .insert(storageLocations)
      .values({
        name: location.name,
        description: location.description,
        parentId: take(locations, location.parentRef, "location"),
      })
      .returning({ id: storageLocations.id });
    if (!row) throw new AppError(`Could not restore location ${location.name}.`);
    locations.set(location.ref, row.id);
  }

  if (snapshot.stockLots.length) {
    await db.insert(stockLots).values(
      snapshot.stockLots.map((lot) => ({
        componentId: take(componentIds, lot.componentRef, "component")!,
        locationId: take(locations, lot.locationRef, "location")!,
        quantity: lot.quantity,
        minimumQuantity: lot.minimumQuantity,
        unit: lot.unit,
      })),
    );
  }

  const movements = new Map<string, number>();
  for (const movement of snapshot.stockMovements) {
    const [row] = await db
      .insert(stockMovements)
      .values({
        kind: movement.kind,
        componentId: take(componentIds, movement.componentRef, "component")!,
        fromLocationId: take(locations, movement.fromLocationRef, "location"),
        toLocationId: take(locations, movement.toLocationRef, "location"),
        quantity: movement.quantity,
        unit: movement.unit,
        note: movement.note,
        createdAt: when(movement.createdAt),
      })
      .returning({ id: stockMovements.id });
    if (!row) throw new AppError("Could not restore a stock movement.");
    movements.set(movement.ref, row.id);
  }

  if (snapshot.physicalItems.length) {
    await db.insert(physicalItems).values(
      snapshot.physicalItems.map((item) => ({
        componentId: take(componentIds, item.componentRef, "component"),
        locationId: take(locations, item.locationRef, "location"),
        label: item.label,
        serialNumber: blank(item.serialNumber),
        notes: item.notes,
        lifecycle: item.lifecycle,
      })),
    );
  }

  const models = new Map<string, number>();
  for (const model of snapshot.batteryModels) {
    const [row] = await db
      .insert(batteryModels)
      .values({
        manufacturer: model.manufacturer,
        model: model.model,
        chemistry: model.chemistry,
        formFactor: model.formFactor,
        nominalVoltageV: blank(model.nominalVoltageV),
        nominalCapacityMah: blank(model.nominalCapacityMah),
        maxChargeVoltageV: blank(model.maxChargeVoltageV),
        cutoffVoltageV: blank(model.cutoffVoltageV),
        maxChargeCurrentA: blank(model.maxChargeCurrentA),
        maxDischargeCurrentA: blank(model.maxDischargeCurrentA),
        notes: model.notes,
        lifecycle: model.lifecycle,
      })
      .returning({ id: batteryModels.id });
    if (!row) throw new AppError(`Could not restore battery model ${model.model}.`);
    models.set(model.ref, row.id);
    if (model.attributes.length) {
      await db.insert(batteryModelAttributeValues).values(
        model.attributes.map((attribute) => {
          const definition = definitionByCode.get(attribute.code);
          if (!definition) throw new AppError(`Unknown specification ${attribute.code} on ${model.model}.`);
          return { batteryModelId: row.id, attributeDefinitionId: definition.id, ...attributeColumns(definition.dataType, attribute.value) };
        }),
      );
    }
  }

  const packs = new Map<string, number>();
  for (const pack of snapshot.batteryPacks) {
    const [row] = await db.insert(batteryPacks).values({ name: pack.name, notes: pack.notes }).returning({ id: batteryPacks.id });
    if (!row) throw new AppError(`Could not restore battery pack ${pack.name}.`);
    packs.set(pack.ref, row.id);
  }

  const cells = new Map<string, number>();
  for (const cell of snapshot.batteries) {
    const [row] = await db
      .insert(batteries)
      .values({
        batteryModelId: take(models, cell.modelRef, "battery model")!,
        locationId: take(locations, cell.locationRef, "location"),
        packId: take(packs, cell.packRef, "battery pack"),
        code: cell.code,
        status: cell.status,
        acquiredOn: blank(cell.acquiredOn),
        source: cell.source,
        photoUrl: blank(cell.photoUrl),
        packGroup: cell.packGroup,
        notes: cell.notes,
        ownerSubject: blank(cell.ownerSubject),
      })
      .returning({ id: batteries.id });
    if (!row) throw new AppError(`Could not restore cell ${cell.code}.`);
    cells.set(cell.ref, row.id);
  }

  if (snapshot.batteryPhotos.length) {
    await db.insert(batteryPhotos).values(
      snapshot.batteryPhotos.map((photo) => ({
        batteryId: take(cells, photo.batteryRef, "cell")!,
        url: photo.url,
        caption: photo.caption,
        createdAt: when(photo.createdAt),
      })),
    );
  }

  if (snapshot.batteryChemistries.length) {
    await db.insert(batteryChemistries).values(snapshot.batteryChemistries.map((row) => ({ name: row.name, notes: row.notes })));
  }

  for (const profile of snapshot.packageProfiles) {
    const [row] = await db
      .insert(packageProfiles)
      .values({ name: profile.name, kind: profile.kind, dimensions: profile.dimensions, notes: profile.notes })
      .returning({ id: packageProfiles.id });
    if (!row) throw new AppError(`Could not restore package ${profile.name}.`);
    if (profile.images.length) {
      await db.insert(packageImages).values(
        profile.images.map((image) => ({
          packageProfileId: row.id,
          url: image.url,
          caption: image.caption,
          createdAt: when(image.createdAt),
        })),
      );
    }
  }

  const instruments = new Map<string, number>();
  for (const instrument of snapshot.instruments) {
    const [row] = await db
      .insert(testInstruments)
      .values({ name: instrument.name, notes: instrument.notes })
      .returning({ id: testInstruments.id });
    if (!row) throw new AppError(`Could not restore instrument ${instrument.name}.`);
    instruments.set(instrument.ref, row.id);
    if (instrument.images.length) {
      await db.insert(instrumentImages).values(
        instrument.images.map((image) => ({
          instrumentId: row.id,
          url: image.url,
          caption: image.caption,
          createdAt: when(image.createdAt),
        })),
      );
    }
  }

  const tests = new Map<string, number>();
  for (const test of snapshot.batteryTests) {
    const [row] = await db
      .insert(batteryTests)
      .values({
        batteryId: take(cells, test.batteryRef, "cell")!,
        testedAt: when(test.testedAt),
        kind: test.kind,
        voltageV: blank(test.voltageV),
        internalResistanceMohm: blank(test.internalResistanceMohm),
        capacityMah: blank(test.capacityMah),
        customLabel: blank(test.customLabel),
        customValue: blank(test.customValue),
        customUnit: blank(test.customUnit),
        equipment: test.equipment,
        method: test.method,
        conditions: test.conditions,
        temperatureC: blank(test.temperatureC),
        energyWh: blank(test.energyWh),
        dischargeCurrentA: blank(test.dischargeCurrentA),
        startingVoltageV: blank(test.startingVoltageV),
        cutoffVoltageV: blank(test.cutoffVoltageV),
        durationMinutes: blank(test.durationMinutes),
        attachmentUrl: blank(test.attachmentUrl),
        attachmentCsv: test.attachmentCsv,
        notes: test.notes,
        voided: test.voided,
        voidReason: blank(test.voidReason),
        recordedAt: when(test.recordedAt ?? test.testedAt),
      })
      .returning({ id: batteryTests.id });
    if (!row) throw new AppError("Could not restore a battery test.");
    tests.set(test.ref, row.id);
    if (test.instrumentRefs.length) {
      await db.insert(batteryTestInstruments).values(
        test.instrumentRefs.map((instrumentRef) => ({
          testId: row.id,
          instrumentId: take(instruments, instrumentRef, "instrument")!,
        })),
      );
    }
  }

  for (const cell of snapshot.batteries) {
    if (!cell.baselineTestRef) continue;
    await db
      .update(batteries)
      .set({ baselineTestId: take(tests, cell.baselineTestRef, "battery test") })
      .where(sql`${batteries.id} = ${take(cells, cell.ref, "cell")}`);
  }

  const projectIds = new Map<string, number>();
  const lineIds = new Map<string, number>();
  for (const project of snapshot.projects) {
    const [row] = await db
      .insert(projects)
      .values({
        name: project.name,
        summary: project.summary,
        notes: project.notes,
        status: project.status,
        startedOn: blank(project.startedOn),
        dueOn: blank(project.dueOn),
        ownerSubject: blank(project.ownerSubject),
      })
      .returning({ id: projects.id });
    if (!row) throw new AppError(`Could not restore project ${project.name}.`);
    projectIds.set(project.ref, row.id);
    if (project.images.length) {
      await db.insert(projectImages).values(
        project.images.map((image) => ({
          projectId: row.id,
          url: image.url,
          caption: image.caption,
          createdAt: when(image.createdAt),
        })),
      );
    }
    for (const line of project.lines) {
      const [saved] = await db
        .insert(bomLines)
        .values({
          projectId: row.id,
          componentId: take(componentIds, line.componentRef, "component")!,
          quantityRequired: line.quantityRequired,
          referenceDesignators: line.referenceDesignators,
          partValue: line.partValue,
          footprint: line.footprint,
          notes: line.notes,
          optional: line.optional,
        })
        .returning({ id: bomLines.id });
      if (!saved) throw new AppError(`Could not restore a BOM line for ${project.name}.`);
      lineIds.set(line.ref, saved.id);
    }
  }

  if (snapshot.reservations.length) {
    await db.insert(projectReservations).values(
      snapshot.reservations.map((row) => ({
        projectId: take(projectIds, row.projectRef, "project")!,
        componentId: take(componentIds, row.componentRef, "component")!,
        quantity: row.quantity,
      })),
    );
  }

  if (snapshot.materialEvents.length) {
    await db.insert(projectMaterialEvents).values(
      snapshot.materialEvents.map((row) => ({
        projectId: take(projectIds, row.projectRef, "project")!,
        componentId: take(componentIds, row.componentRef, "component")!,
        bomLineId: take(lineIds, row.bomLineRef, "BOM line"),
        kind: row.kind,
        quantity: row.quantity,
        locationId: take(locations, row.locationRef, "location"),
        stockMovementId: take(movements, row.stockMovementRef, "stock movement"),
        note: row.note,
        createdAt: when(row.createdAt),
      })),
    );
  }

  const created =
    snapshot.categories.length +
    snapshot.attributeDefinitions.length +
    snapshot.components.length +
    snapshot.locations.length +
    snapshot.stockLots.length +
    snapshot.stockMovements.length +
    snapshot.physicalItems.length +
    snapshot.batteryModels.length +
    snapshot.batteries.length +
    snapshot.batteryTests.length +
    snapshot.packageProfiles.length +
    snapshot.projects.length +
    snapshot.reservations.length +
    snapshot.materialEvents.length;
  const { markLabWrite } = await import("@/server/lab-write");
  markLabWrite(db);
  return {
    created,
    updated: 0,
    skipped: 0,
    notes: [`Replaced the lab with the snapshot exported at ${snapshot.exportedAt}.`],
  };
}
