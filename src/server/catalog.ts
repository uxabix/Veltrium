import { and, asc, eq, ilike, inArray, or, sql } from "drizzle-orm";
import {
  attributeDefinitions,
  attributeEnumOptions,
  componentAttributeValues,
  componentCategories,
  components,
} from "@/db/schema";
import type { AppDatabase } from "@/db/client";
import { AppError, ConflictError } from "./errors";
import { compareNumbers } from "./numeric";
import {
  attributeDefinitionSchema,
  catalogFilterSchema,
  componentInputSchema,
  type attributeTypeSchema,
} from "./validators";
import type { z } from "zod";

export type CatalogFilters = z.infer<typeof catalogFilterSchema>;
type AttributeType = z.infer<typeof attributeTypeSchema>;

async function bumpComponent(db: AppDatabase, id: number, version: number) {
  const updated = await db
    .update(components)
    .set({ version: version + 1, updatedAt: new Date() })
    .where(and(eq(components.id, id), eq(components.version, version)))
    .returning({ id: components.id });
  if (updated.length === 0) throw new ConflictError();
}

export async function listCategories(db: AppDatabase) {
  return db.select().from(componentCategories).orderBy(asc(componentCategories.name));
}

export async function createCategory(db: AppDatabase, name: string, description: string) {
  const trimmed = name.trim();
  if (!trimmed) throw new AppError("Enter a category name.");
  const created = await db
    .insert(componentCategories)
    .values({ name: trimmed, description: description.trim() })
    .returning();
  return created[0];
}

export async function searchComponents(db: AppDatabase, filters: CatalogFilters) {
  const conditions = [];
  if (!filters.includeArchived) conditions.push(eq(components.lifecycle, "active"));
  if (filters.categoryId) conditions.push(eq(components.categoryId, filters.categoryId));
  if (filters.q) {
    const pattern = `%${filters.q}%`;
    conditions.push(
      or(
        ilike(components.name, pattern),
        ilike(components.manufacturer, pattern),
        ilike(components.manufacturerPartNumber, pattern),
        ilike(components.description, pattern),
      ),
    );
  }

  let rows = await db
    .select({
      id: components.id,
      name: components.name,
      manufacturer: components.manufacturer,
      manufacturerPartNumber: components.manufacturerPartNumber,
      lifecycle: components.lifecycle,
      categoryName: componentCategories.name,
      description: components.description,
    })
    .from(components)
    .leftJoin(componentCategories, eq(components.categoryId, componentCategories.id))
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(asc(components.name));

  if (filters.attributeId && filters.operator && filters.value) {
    const definition = await getAttributeDefinition(db, filters.attributeId);
    if (!definition) throw new AppError("Choose a valid specification.");
    const matches = await matchingComponentIds(db, definition.id, definition.dataType as AttributeType, filters.operator, filters.value);
    rows = rows.filter((row) => matches.has(row.id));
  }

  const ids = rows.map((row) => row.id);
  const specs = ids.length
    ? await db
        .select({
          componentId: componentAttributeValues.componentId,
          label: attributeDefinitions.label,
          unit: attributeDefinitions.unit,
          dataType: attributeDefinitions.dataType,
          valueNumber: componentAttributeValues.valueNumber,
          valueText: componentAttributeValues.valueText,
          valueBoolean: componentAttributeValues.valueBoolean,
        })
        .from(componentAttributeValues)
        .innerJoin(attributeDefinitions, eq(attributeDefinitions.id, componentAttributeValues.attributeDefinitionId))
        .where(inArray(componentAttributeValues.componentId, ids))
    : [];

  return rows.map((row) => ({
    ...row,
    specs: specs
      .filter((spec) => spec.componentId === row.id)
      .map((spec) => formatSpec(spec)),
  }));
}

function formatSpec(spec: {
  label: string;
  unit: string | null;
  dataType: string;
  valueNumber: string | null;
  valueText: string | null;
  valueBoolean: boolean | null;
}) {
  const value =
    spec.dataType === "number"
      ? spec.valueNumber
      : spec.dataType === "boolean"
        ? spec.valueBoolean ? "yes" : "no"
        : spec.valueText;
  return spec.unit && spec.dataType === "number" ? `${spec.label} ${value} ${spec.unit}` : `${spec.label} ${value}`;
}

async function matchingComponentIds(
  db: AppDatabase,
  definitionId: number,
  dataType: AttributeType,
  operator: "eq" | "gte" | "lte" | "contains",
  rawValue: string,
) {
  const values = await db
    .select()
    .from(componentAttributeValues)
    .where(eq(componentAttributeValues.attributeDefinitionId, definitionId));

  const ids = new Set<number>();
  for (const row of values) {
    if (dataType === "number") {
      if (!row.valueNumber || !/^-?\d+(\.\d+)?$/.test(rawValue)) continue;
      const comparison = compareNumbers(row.valueNumber, rawValue);
      const ok = operator === "gte" ? comparison >= 0 : operator === "lte" ? comparison <= 0 : comparison === 0;
      if (operator === "contains") throw new AppError("Numeric specifications use equal, at least, or at most.");
      if (ok) ids.add(row.componentId);
    } else if (dataType === "boolean") {
      const expected = rawValue === "true" || rawValue === "yes";
      if (operator !== "eq") throw new AppError("Boolean specifications only support equals.");
      if (row.valueBoolean === expected) ids.add(row.componentId);
    } else {
      const text = row.valueText ?? "";
      const ok =
        operator === "contains"
          ? text.toLowerCase().includes(rawValue.toLowerCase())
          : text.toLowerCase() === rawValue.toLowerCase();
      if (operator === "gte" || operator === "lte") {
        throw new AppError("Text specifications use equals or contains.");
      }
      if (ok) ids.add(row.componentId);
    }
  }
  return ids;
}

export async function getComponent(db: AppDatabase, id: number) {
  const [component] = await db.select().from(components).where(eq(components.id, id));
  if (!component) return null;
  const [category] = component.categoryId
    ? await db.select().from(componentCategories).where(eq(componentCategories.id, component.categoryId))
    : [];
  const values = await db
    .select({
      id: componentAttributeValues.id,
      definitionId: attributeDefinitions.id,
      code: attributeDefinitions.code,
      label: attributeDefinitions.label,
      dataType: attributeDefinitions.dataType,
      unit: attributeDefinitions.unit,
      valueNumber: componentAttributeValues.valueNumber,
      valueText: componentAttributeValues.valueText,
      valueBoolean: componentAttributeValues.valueBoolean,
    })
    .from(componentAttributeValues)
    .innerJoin(attributeDefinitions, eq(attributeDefinitions.id, componentAttributeValues.attributeDefinitionId))
    .where(eq(componentAttributeValues.componentId, id))
    .orderBy(asc(attributeDefinitions.label));
  return { ...component, categoryName: category?.name ?? null, values };
}

export async function createComponent(db: AppDatabase, input: unknown) {
  const parsed = componentInputSchema.parse(input);
  const created = await db
    .insert(components)
    .values({
      categoryId: parsed.categoryId,
      manufacturer: parsed.manufacturer,
      manufacturerPartNumber: parsed.manufacturerPartNumber,
      name: parsed.name,
      description: parsed.description,
      datasheetUrl: parsed.datasheetUrl,
      lifecycle: parsed.lifecycle,
    })
    .returning();
  return created[0];
}

export async function updateComponent(db: AppDatabase, id: number, input: unknown) {
  const parsed = componentInputSchema.parse(input);
  if (!parsed.version) throw new AppError("Reload the page and try again.");
  const updated = await db
    .update(components)
    .set({
      categoryId: parsed.categoryId,
      manufacturer: parsed.manufacturer,
      manufacturerPartNumber: parsed.manufacturerPartNumber,
      name: parsed.name,
      description: parsed.description,
      datasheetUrl: parsed.datasheetUrl,
      lifecycle: parsed.lifecycle,
      version: parsed.version + 1,
      updatedAt: new Date(),
    })
    .where(and(eq(components.id, id), eq(components.version, parsed.version)))
    .returning();
  if (updated.length === 0) throw new ConflictError();
  return updated[0];
}

export async function listAttributeDefinitions(db: AppDatabase, subject?: "component" | "battery_model") {
  const rows = await db
    .select()
    .from(attributeDefinitions)
    .where(subject ? eq(attributeDefinitions.subject, subject) : undefined)
    .orderBy(asc(attributeDefinitions.label));
  const options = rows.length
    ? await db
        .select()
        .from(attributeEnumOptions)
        .where(inArray(attributeEnumOptions.attributeDefinitionId, rows.map((row) => row.id)))
        .orderBy(asc(attributeEnumOptions.sortOrder), asc(attributeEnumOptions.value))
    : [];
  return rows.map((row) => ({
    ...row,
    options: options.filter((option) => option.attributeDefinitionId === row.id),
  }));
}

async function getAttributeDefinition(db: AppDatabase, id: number) {
  const [row] = await db.select().from(attributeDefinitions).where(eq(attributeDefinitions.id, id));
  return row ?? null;
}

export async function createAttributeDefinition(db: AppDatabase, input: unknown) {
  const parsed = attributeDefinitionSchema.parse(input);
  if (parsed.dataType === "enum" && parsed.options.length === 0) {
    throw new AppError("Enter at least one option for an enumeration, separated by commas.");
  }
  return db.transaction(async (tx) => {
    const created = await tx
      .insert(attributeDefinitions)
      .values({
        code: parsed.code,
        label: parsed.label,
        dataType: parsed.dataType,
        unit: parsed.unit,
        categoryId: parsed.categoryId,
        subject: parsed.subject,
      })
      .returning();
    const definition = created[0];
    if (!definition) throw new AppError("The specification could not be saved.");
    if (parsed.dataType === "enum") {
      await tx.insert(attributeEnumOptions).values(
        parsed.options.map((value, index) => ({
          attributeDefinitionId: definition.id,
          value,
          sortOrder: index,
        })),
      );
    }
    return definition;
  });
}

export async function saveComponentAttributes(
  db: AppDatabase,
  componentId: number,
  version: number,
  entries: { definitionId: number; value: string }[],
) {
  const definitions = await listAttributeDefinitions(db, "component");
  const byId = new Map(definitions.map((definition) => [definition.id, definition]));
  await db.transaction(async (tx) => {
    await bumpComponent(tx, componentId, version);
    for (const entry of entries) {
      const definition = byId.get(entry.definitionId);
      if (!definition) throw new AppError("Unknown specification.");
      const blank = entry.value.trim() === "";
      if (blank) {
        await tx
          .delete(componentAttributeValues)
          .where(
            and(
              eq(componentAttributeValues.componentId, componentId),
              eq(componentAttributeValues.attributeDefinitionId, definition.id),
            ),
          );
        continue;
      }
      const payload = valuePayload(definition.dataType as AttributeType, entry.value.trim(), definition.options.map((option) => option.value));
      await tx
        .insert(componentAttributeValues)
        .values({ componentId, attributeDefinitionId: definition.id, ...payload })
        .onConflictDoUpdate({
          target: [componentAttributeValues.componentId, componentAttributeValues.attributeDefinitionId],
          set: payload,
        });
    }
  });
}

export function valuePayload(dataType: AttributeType, value: string, options: string[]) {
  if (dataType === "number") {
    if (!/^-?\d+(\.\d+)?$/.test(value)) throw new AppError("Enter a plain decimal number.");
    return { valueNumber: value, valueText: null, valueBoolean: null };
  }
  if (dataType === "boolean") {
    if (!["true", "false", "yes", "no"].includes(value)) throw new AppError("Choose yes or no.");
    return { valueNumber: null, valueText: null, valueBoolean: value === "true" || value === "yes" };
  }
  if (dataType === "enum" && !options.some((option) => option.toLowerCase() === value.toLowerCase())) {
    throw new AppError("Choose one of the listed options.");
  }
  const stored = dataType === "enum" ? options.find((option) => option.toLowerCase() === value.toLowerCase()) ?? value : value;
  return { valueNumber: null, valueText: stored, valueBoolean: null };
}

export async function countComponents(db: AppDatabase) {
  const result = await db.execute(sql`select count(*)::int as count from components`);
  const rows = Array.isArray(result) ? result : result.rows;
  return Number(rows[0]?.count ?? 0);
}
