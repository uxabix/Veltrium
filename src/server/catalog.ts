import { and, asc, desc, eq, ilike, inArray, ne, or, sql } from "drizzle-orm";
import {
  attributeDefinitions,
  attributeEnumOptions,
  componentAttributeValues,
  componentCategories,
  components,
} from "@/db/schema";
import type { AppDatabase } from "@/db/client";
import { markLabWrite } from "@/server/lab-write";
import { AppError, ConflictError, errorMessage } from "./errors";
import { compareNumbers } from "./numeric";
import { onHandByComponent } from "./stock-totals";
import {
  attributeDefinitionSchema,
  componentInputSchema,
  type attributeTypeSchema,
  type catalogSortSchema,
  type filterOperatorSchema,
} from "./validators";
import type { z } from "zod";

type AttributeType = z.infer<typeof attributeTypeSchema>;
type FilterOperator = z.infer<typeof filterOperatorSchema>;
type CatalogSort = z.infer<typeof catalogSortSchema>;

export type CatalogFilters = {
  q: string;
  categoryId: number | null;
  attributeId: number | null;
  operator?: FilterOperator;
  value: string;
  valueMax?: string;
  attributeId2?: number | null;
  operator2?: FilterOperator;
  value2?: string;
  valueMax2?: string;
  sort?: CatalogSort;
  page?: number;
  pageSize?: number;
  includeArchived: boolean;
};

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

export function categoryPath(
  categories: { id: number; name: string; parentId: number | null }[],
  id: number | null,
): string {
  if (!id) return "";
  const byId = new Map(categories.map((c) => [c.id, c]));
  const parts: string[] = [];
  const seen = new Set<number>();
  let current = byId.get(id);
  while (current && !seen.has(current.id)) {
    seen.add(current.id);
    parts.unshift(current.name);
    current = current.parentId ? byId.get(current.parentId) : undefined;
  }
  return parts.join(" / ");
}

export function descendantCategoryIds(
  categories: { id: number; parentId: number | null }[],
  rootId: number,
): number[] {
  const result = [rootId];
  const queue = [rootId];
  const seen = new Set<number>([rootId]);
  while (queue.length > 0) {
    const parent = queue.shift()!;
    for (const cat of categories) {
      if (cat.parentId === parent && !seen.has(cat.id)) {
        seen.add(cat.id);
        result.push(cat.id);
        queue.push(cat.id);
      }
    }
  }
  return result;
}

export function ancestorCategoryIds(
  categories: { id: number; parentId: number | null }[],
  leafId: number | null,
): number[] {
  if (!leafId) return [];
  const byId = new Map(categories.map((c) => [c.id, c]));
  const result: number[] = [];
  const seen = new Set<number>();
  let current = byId.get(leafId);
  while (current && !seen.has(current.id)) {
    seen.add(current.id);
    result.push(current.id);
    current = current.parentId ? byId.get(current.parentId) : undefined;
  }
  return result;
}

export async function createCategory(
  db: AppDatabase,
  name: string,
  description: string,
  parentId?: number | null,
) {
  const trimmed = name.trim();
  if (!trimmed) throw new AppError("Enter a category name.");
  if (parentId) {
    const [parent] = await db.select().from(componentCategories).where(eq(componentCategories.id, parentId));
    if (!parent) throw new AppError("Choose a valid parent category.");
  }
  const [existing] = await db
    .select({ id: componentCategories.id })
    .from(componentCategories)
    .where(sql`lower(${componentCategories.name}) = lower(${trimmed})`);
  if (existing) throw new AppError("A category with this name already exists.");

  const created = await db
    .insert(componentCategories)
    .values({ name: trimmed, description: description.trim(), parentId: parentId ?? null })
    .returning();
  markLabWrite(db);
  return created[0];
}

async function applySpecFilter(
  db: AppDatabase,
  rows: { id: number }[],
  attributeId: number | null | undefined,
  operator: FilterOperator | undefined,
  value: string | undefined,
  valueMax: string | undefined,
) {
  if (!attributeId || !operator || (!value && !valueMax)) return rows;
  const definition = await getAttributeDefinition(db, attributeId);
  if (!definition) throw new AppError("Choose a valid specification.");
  const matches = await matchingComponentIds(
    db,
    definition.id,
    definition.dataType as AttributeType,
    operator,
    value ?? "",
    valueMax ?? "",
  );
  return rows.filter((row) => matches.has(row.id));
}

export async function searchComponentsPaged(db: AppDatabase, filters: CatalogFilters) {
  const allCategories = await listCategories(db);
  const categoryNameById = new Map(allCategories.map((c) => [c.id, categoryPath(allCategories, c.id)]));

  const conditions = [];
  if (!filters.includeArchived) conditions.push(eq(components.lifecycle, "active"));
  if (filters.categoryId) {
    const catIds = descendantCategoryIds(allCategories, filters.categoryId);
    conditions.push(inArray(components.categoryId, catIds));
  }
  if (filters.q) {
    const pattern = `%${filters.q.replace(/[\\%_]/g, "\\$&")}%`;
    conditions.push(
      or(
        ilike(components.name, pattern),
        ilike(components.manufacturer, pattern),
        ilike(components.manufacturerPartNumber, pattern),
        ilike(components.description, pattern),
        ilike(components.supplierName, pattern),
        ilike(components.supplierPartNumber, pattern),
      ),
    );
  }

  const orderBy =
    filters.sort === "name_desc"
      ? desc(components.name)
      : filters.sort === "manufacturer"
        ? asc(components.manufacturer)
        : filters.sort === "newest"
          ? desc(components.id)
          : asc(components.name);

  let rows = await db
    .select({
      id: components.id,
      name: components.name,
      manufacturer: components.manufacturer,
      manufacturerPartNumber: components.manufacturerPartNumber,
      lifecycle: components.lifecycle,
      categoryId: components.categoryId,
      description: components.description,
      supplierName: components.supplierName,
      imageUrl: components.imageUrl,
      accentColor: components.accentColor,
    })
    .from(components)
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(orderBy, asc(components.id));

  rows = await applySpecFilter(db, rows, filters.attributeId, filters.operator, filters.value, filters.valueMax) as typeof rows;
  rows = await applySpecFilter(db, rows, filters.attributeId2, filters.operator2, filters.value2, filters.valueMax2) as typeof rows;

  if (filters.sort === "stock_asc" || filters.sort === "stock_desc") {
    const totals = await onHandByComponent(db);
    rows.sort((left, right) => {
      const cmp = compareNumbers(totals.get(left.id) ?? "0", totals.get(right.id) ?? "0");
      const directed = filters.sort === "stock_desc" ? -cmp : cmp;
      return directed === 0 ? left.name.localeCompare(right.name) : directed;
    });
  }

  const total = rows.length;
  const pageSize = filters.pageSize ?? 25;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(Math.max(1, filters.page ?? 1), totalPages);
  const pagedRows = rows.slice((page - 1) * pageSize, page * pageSize);

  const ids = pagedRows.map((row) => row.id);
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

  return {
    rows: pagedRows.map((row) => ({
      ...row,
      categoryName: row.categoryId ? categoryNameById.get(row.categoryId) ?? null : null,
          specs: specs
            .filter((spec) => spec.componentId === row.id)
            .map((spec) => ({
              text: formatSpec(spec),
              unit: spec.unit,
              label: spec.label,
            })),
    })),
    total,
    page,
    pageSize,
    totalPages,
  };
}

export async function searchComponents(db: AppDatabase, filters: CatalogFilters) {
  const result = await searchComponentsPaged(db, { ...filters, page: 1, pageSize: 10000 });
  return result.rows;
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
  operator: FilterOperator,
  rawValue: string,
  rawMax: string,
) {
  const values = await db
    .select()
    .from(componentAttributeValues)
    .where(eq(componentAttributeValues.attributeDefinitionId, definitionId));

  const ids = new Set<number>();
  for (const row of values) {
    if (dataType === "number") {
      if (operator === "contains") throw new AppError("Numeric specifications use equal, at least, at most, or range.");
      if (!row.valueNumber) continue;
      if (operator === "range") {
        const hasMin = /^-?\d+(\.\d+)?$/.test(rawValue);
        const hasMax = /^-?\d+(\.\d+)?$/.test(rawMax);
        if (!hasMin && !hasMax) continue;
        const okMin = !hasMin || compareNumbers(row.valueNumber, rawValue) >= 0;
        const okMax = !hasMax || compareNumbers(row.valueNumber, rawMax) <= 0;
        if (okMin && okMax) ids.add(row.componentId);
      } else {
        if (!/^-?\d+(\.\d+)?$/.test(rawValue)) continue;
        const comparison = compareNumbers(row.valueNumber, rawValue);
        const ok = operator === "gte" ? comparison >= 0 : operator === "lte" ? comparison <= 0 : comparison === 0;
        if (ok) ids.add(row.componentId);
      }
    } else if (dataType === "boolean") {
      const expected = rawValue === "true" || rawValue === "yes";
      if (operator !== "eq") throw new AppError("Boolean specifications only support equals.");
      if (row.valueBoolean === expected) ids.add(row.componentId);
    } else {
      const text = row.valueText ?? "";
      if (operator === "gte" || operator === "lte" || operator === "range") {
        throw new AppError("Text specifications use equals or contains.");
      }
      const ok =
        operator === "contains"
          ? text.toLowerCase().includes(rawValue.toLowerCase())
          : text.toLowerCase() === rawValue.toLowerCase();
      if (ok) ids.add(row.componentId);
    }
  }
  return ids;
}

export async function getComponent(db: AppDatabase, id: number) {
  const [component] = await db.select().from(components).where(eq(components.id, id));
  if (!component) return null;
  const allCategories = await listCategories(db);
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
  return {
    ...component,
    categoryName: component.categoryId ? categoryPath(allCategories, component.categoryId) || null : null,
    ancestorCategoryIds: ancestorCategoryIds(allCategories, component.categoryId),
    values,
  };
}

export async function getComponentsForCompare(db: AppDatabase, ids: number[]) {
  const uniqueIds = [...new Set(ids.filter((id) => Number.isInteger(id) && id > 0))].slice(0, 10);
  if (uniqueIds.length === 0) return { items: [], attributes: [] };
  const items = await Promise.all(uniqueIds.map((id) => getComponent(db, id)));
  const found = items.filter((item): item is NonNullable<typeof item> => item !== null);
  const attrMap = new Map<number, { id: number; label: string; unit: string | null; dataType: string }>();
  for (const item of found) {
    for (const val of item.values) {
      if (!attrMap.has(val.definitionId)) {
        attrMap.set(val.definitionId, {
          id: val.definitionId,
          label: val.label,
          unit: val.unit,
          dataType: val.dataType,
        });
      }
    }
  }
  const attributes = [...attrMap.values()].sort((a, b) => a.label.localeCompare(b.label));
  return { items: found, attributes };
}

async function assertNoDuplicateMpn(
  db: AppDatabase,
  manufacturer: string,
  mpn: string,
  excludeId?: number,
) {
  if (!mpn.trim()) return;
  const conditions = [
    sql`lower(${components.manufacturer}) = lower(${manufacturer.trim()})`,
    sql`lower(${components.manufacturerPartNumber}) = lower(${mpn.trim()})`,
  ];
  if (excludeId !== undefined) conditions.push(ne(components.id, excludeId));
  const [dup] = await db
    .select({ id: components.id, name: components.name })
    .from(components)
    .where(and(...conditions));
  if (dup) {
    throw new AppError(
      `A component with manufacturer "${manufacturer || "—"}" and part number "${mpn}" already exists (${dup.name}).`,
    );
  }
}

export async function createComponent(db: AppDatabase, input: unknown) {
  const parsed = componentInputSchema.parse(input);
  await assertNoDuplicateMpn(db, parsed.manufacturer, parsed.manufacturerPartNumber);
  const created = await db
    .insert(components)
    .values({
      categoryId: parsed.categoryId,
      manufacturer: parsed.manufacturer,
      manufacturerPartNumber: parsed.manufacturerPartNumber,
      name: parsed.name,
      description: parsed.description,
      datasheetUrl: parsed.datasheetUrl,
      imageUrl: parsed.imageUrl,
      notes: parsed.notes,
      supplierName: parsed.supplierName,
      supplierUrl: parsed.supplierUrl,
      supplierPartNumber: parsed.supplierPartNumber,
      lifecycle: parsed.lifecycle,
      accentColor: parsed.accentOn && /^#[0-9a-fA-F]{6}$/.test(parsed.accentColor ?? "") ? parsed.accentColor! : null,
    })
    .returning();
  markLabWrite(db);
  return created[0];
}

export async function updateComponent(db: AppDatabase, id: number, input: unknown) {
  const parsed = componentInputSchema.parse(input);
  if (!parsed.version) throw new AppError("Reload the page and try again.");
  await assertNoDuplicateMpn(db, parsed.manufacturer, parsed.manufacturerPartNumber, id);
  const updated = await db
    .update(components)
    .set({
      categoryId: parsed.categoryId,
      manufacturer: parsed.manufacturer,
      manufacturerPartNumber: parsed.manufacturerPartNumber,
      name: parsed.name,
      description: parsed.description,
      datasheetUrl: parsed.datasheetUrl,
      imageUrl: parsed.imageUrl,
      notes: parsed.notes,
      supplierName: parsed.supplierName,
      supplierUrl: parsed.supplierUrl,
      supplierPartNumber: parsed.supplierPartNumber,
      lifecycle: parsed.lifecycle,
      accentColor: parsed.accentOn && /^#[0-9a-fA-F]{6}$/.test(parsed.accentColor ?? "") ? parsed.accentColor! : null,
      version: parsed.version + 1,
      updatedAt: new Date(),
    })
    .where(and(eq(components.id, id), eq(components.version, parsed.version)))
    .returning();
  if (updated.length === 0) throw new ConflictError();
  markLabWrite(db);
  return updated[0];
}

export async function deleteComponent(db: AppDatabase, id: number) {
  try {
    await db.transaction(async (tx) => {
      await tx.delete(componentAttributeValues).where(eq(componentAttributeValues.componentId, id));
      const deleted = await tx.delete(components).where(eq(components.id, id)).returning({ id: components.id });
      if (deleted.length === 0) throw new AppError("Component not found.");
    });
    markLabWrite(db);
  } catch (error) {
    if (error instanceof AppError) throw error;
    const message = errorMessage(error);
    if (/referenced|foreign key|violates|23503|restrict/i.test(message)) {
      throw new AppError("This component is referenced by stock, physical items, or a BOM and cannot be deleted. Archive it instead.");
    }
    throw error;
  }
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
  const definition = await db.transaction(async (tx) => {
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
    const row = created[0];
    if (!row) throw new AppError("The specification could not be saved.");
    if (parsed.dataType === "enum") {
      await tx.insert(attributeEnumOptions).values(
        parsed.options.map((value, index) => ({
          attributeDefinitionId: row.id,
          value,
          sortOrder: index,
        })),
      );
    }
    return row;
  });
  markLabWrite(db);
  return definition;
}

export async function updateAttributeDefinition(db: AppDatabase, id: number, input: unknown) {
  const source = input as Record<string, unknown>;
  const label = String(source.label ?? "").trim();
  if (!label) throw new AppError("Enter a label.");
  const unit = String(source.unit ?? "").trim() || null;
  const rawCategory = String(source.categoryId ?? "").trim();
  const categoryId = rawCategory ? Number(rawCategory) : null;
  const options = String(source.options ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
  const current = await getAttributeDefinition(db, id);
  if (!current) throw new AppError("That specification no longer exists.");
  await db.transaction(async (tx) => {
    await tx
      .update(attributeDefinitions)
      .set({ label, unit, categoryId, updatedAt: new Date() })
      .where(eq(attributeDefinitions.id, id));
    if (current.dataType === "enum" && options.length > 0) {
      await tx.delete(attributeEnumOptions).where(eq(attributeEnumOptions.attributeDefinitionId, id));
      await tx.insert(attributeEnumOptions).values(
        options.map((value, index) => ({ attributeDefinitionId: id, value, sortOrder: index })),
      );
    }
  });
  markLabWrite(db);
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
  markLabWrite(db);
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
