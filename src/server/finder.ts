import { asc, inArray } from "drizzle-orm";
import type { AppDatabase } from "@/db/client";
import {
  batteryModelAttributeValues,
  batteryModels,
  batteries,
  componentAttributeValues,
  componentCategories,
  components,
  stockLots,
} from "@/db/schema";
import { categoryPath, descendantCategoryIds, listAttributeDefinitions, listCategories } from "@/server/catalog";
import { listPackageProfiles } from "@/server/package-profiles-read";
import { lookupPackageThumb, packageThumbByName } from "@/server/package-thumb-utils";
import { addNumbers, compareNumbers } from "@/server/numeric";
import { specPlacement } from "@/lib/spec-groups";
import { BATTERY_FIELDS } from "@/lib/battery-fields";

export type FinderSort =
  | "name_asc"
  | "name_desc"
  | "manufacturer"
  | "newest"
  | "stock_asc"
  | "stock_desc";

export type FinderConstraint = {
  definitionId: number;
  min: string;
  max: string;
  text: string;
  enumValue: string;
  boolValue: "" | "yes" | "no";
};

export type FinderQuery = {
  q: string;
  categoryIds: number[];
  manufacturer: string;
  packageText: string;
  packageNames: string[];
  chemistryNames: string[];
  stock: "any" | "in" | "out";
  stockMin: string;
  stockMax: string;
  includeArchived: boolean;
  includeBatteryModels: boolean;
  includeBatteryCells: boolean;
  constraints: FinderConstraint[];
  sort: string;
};

export type FinderColumn = {
  id: number;
  label: string;
  unit: string | null;
  dataType: string;
  code: string;
  importance: "primary" | "secondary";
  sort: number;
};

export type FinderRow = {
  id: number;
  kind: "part" | "model" | "cell";
  href: string;
  name: string;
  manufacturer: string;
  manufacturerPartNumber: string;
  category: string;
  onHand: string;
  imageUrl?: string | null;
  specs: Record<number, string>;
  numbers: Record<number, string>;
};

export { BATTERY_FIELDS };

const BASE_SORTS = new Set(["name_asc", "name_desc", "manufacturer", "newest", "stock_asc", "stock_desc"]);

function passesQuantity(qty: string, min: string, max: string) {
  const minTrim = min.trim();
  const maxTrim = max.trim();
  if (minTrim && compareNumbers(qty, minTrim) < 0) return false;
  if (maxTrim && compareNumbers(qty, maxTrim) > 0) return false;
  return true;
}

export async function findComponents(db: AppDatabase, query: FinderQuery) {
  const [categories, definitions, batteryDefinitions] = await Promise.all([
    listCategories(db),
    listAttributeDefinitions(db, "component"),
    listAttributeDefinitions(db, "battery_model"),
  ]);
  const allowedCategories = new Set<number>();
  for (const id of query.categoryIds) {
    for (const descendant of descendantCategoryIds(categories, id)) allowedCategories.add(descendant);
  }
  const fieldCategoryIds = new Set(allowedCategories);
  const visibleDefinitions = definitions.filter((definition) => {
    if (query.categoryIds.length === 0) return false;
    if (definition.categoryId === null) return true;
    return fieldCategoryIds.has(definition.categoryId);
  });
  visibleDefinitions.sort((left, right) => {
    const a = specPlacement(left);
    const b = specPlacement(right);
    return a.sort - b.sort || left.label.localeCompare(right.label);
  });

  const parts = await db
    .select({
      id: components.id,
      name: components.name,
      manufacturer: components.manufacturer,
      manufacturerPartNumber: components.manufacturerPartNumber,
      description: components.description,
      notes: components.notes,
      supplierPartNumber: components.supplierPartNumber,
      categoryId: components.categoryId,
      lifecycle: components.lifecycle,
      imageUrl: components.imageUrl,
    })
    .from(components)
    .orderBy(asc(components.name));
  const ids = parts.map((part) => part.id);
  const values = ids.length
    ? await db
        .select({
          componentId: componentAttributeValues.componentId,
          definitionId: componentAttributeValues.attributeDefinitionId,
          valueNumber: componentAttributeValues.valueNumber,
          valueText: componentAttributeValues.valueText,
          valueBoolean: componentAttributeValues.valueBoolean,
        })
        .from(componentAttributeValues)
        .where(inArray(componentAttributeValues.componentId, ids))
    : [];
  const lots = ids.length
    ? await db
        .select({ componentId: stockLots.componentId, quantity: stockLots.quantity })
        .from(stockLots)
        .where(inArray(stockLots.componentId, ids))
    : [];
  const onHand = new Map<number, string>();
  for (const lot of lots) onHand.set(lot.componentId, addNumbers(onHand.get(lot.componentId) ?? "0", lot.quantity));
  const valuesByComponent = new Map<number, typeof values>();
  for (const value of values) {
    const bucket = valuesByComponent.get(value.componentId) ?? [];
    bucket.push(value);
    valuesByComponent.set(value.componentId, bucket);
  }
  const definitionById = new Map(definitions.map((definition) => [definition.id, definition]));
  const packageDefinition = definitions.find((definition) => definition.code === "package");
  const batteriesOn = query.includeBatteryModels || query.includeBatteryCells;
  const partsOn = query.categoryIds.length > 0 || !batteriesOn;
  const needle = query.q.trim().toLowerCase();
  const manufacturerNeedle = query.manufacturer.trim().toLowerCase();
  const packageNeedle = query.packageText.trim().toLowerCase();

  let rows: FinderRow[] = [];
  if (partsOn) for (const part of parts) {
    if (!query.includeArchived && part.lifecycle === "archived") continue;
    if (allowedCategories.size > 0 && (!part.categoryId || !allowedCategories.has(part.categoryId))) continue;
    if (manufacturerNeedle && !part.manufacturer.toLowerCase().includes(manufacturerNeedle)) continue;
    const owned = compareNumbers(onHand.get(part.id) ?? "0", "0") > 0;
    if (query.stock === "in" && !owned) continue;
    if (query.stock === "out" && owned) continue;
    if (!passesQuantity(onHand.get(part.id) ?? "0", query.stockMin, query.stockMax)) continue;
    if (needle) {
      const hay = [part.name, part.manufacturer, part.manufacturerPartNumber, part.description, part.notes, part.supplierPartNumber]
        .join(" ")
        .toLowerCase();
      if (!hay.includes(needle)) continue;
    }
    const partValues = valuesByComponent.get(part.id) ?? [];
    if (packageNeedle && packageDefinition) {
      const packageValue = partValues.find((value) => value.definitionId === packageDefinition.id)?.valueText ?? "";
      if (!packageValue.toLowerCase().includes(packageNeedle)) continue;
    }
    if (query.packageNames.length > 0 && packageDefinition) {
      const packageValue = (partValues.find((value) => value.definitionId === packageDefinition.id)?.valueText ?? "").trim().toLowerCase();
      if (!query.packageNames.some((name) => name.trim().toLowerCase() === packageValue)) continue;
    }
    if (!matchesConstraints(query.constraints.filter((item) => item.definitionId > 0 && definitionById.get(item.definitionId)?.subject !== "battery_model"), partValues, definitionById)) continue;
    const specs: Record<number, string> = {};
    const numbers: Record<number, string> = {};
    for (const value of partValues) {
      const definition = definitionById.get(value.definitionId);
      if (!definition) continue;
      const shown = shownValue(definition.dataType, definition.unit, value);
      if (!shown) continue;
      specs[value.definitionId] = shown;
      if (definition.dataType === "number" && value.valueNumber) numbers[value.definitionId] = value.valueNumber;
    }
    rows.push({
      id: part.id,
      kind: "part",
      href: `/catalog/${part.id}`,
      name: part.name,
      manufacturer: part.manufacturer,
      manufacturerPartNumber: part.manufacturerPartNumber,
      category: part.categoryId ? categoryPath(categories, part.categoryId) : "",
      onHand: onHand.get(part.id) ?? "0",
      imageUrl: part.imageUrl,
      specs,
      numbers,
    });
  }

  if (batteriesOn) {
    const batteryThumbs = packageThumbByName(await listPackageProfiles(db, "battery"));
    const [models, cells, modelValues] = await Promise.all([
      db.select().from(batteryModels).orderBy(asc(batteryModels.manufacturer), asc(batteryModels.model)),
      db.select({ id: batteries.id, code: batteries.code, status: batteries.status, notes: batteries.notes, batteryModelId: batteries.batteryModelId }).from(batteries),
      db.select().from(batteryModelAttributeValues),
    ]);
    const batteryDefinitionById = new Map<number, { dataType: string; unit: string | null; label: string; subject?: string }>();
    for (const field of BATTERY_FIELDS) batteryDefinitionById.set(field.id, field);
    for (const definition of batteryDefinitions) batteryDefinitionById.set(definition.id, definition);
    const valuesByModel = new Map<number, typeof modelValues>();
    for (const value of modelValues) {
      const bucket = valuesByModel.get(value.batteryModelId) ?? [];
      bucket.push(value);
      valuesByModel.set(value.batteryModelId, bucket);
    }
    const cellsByModel = new Map<number, typeof cells>();
    for (const cell of cells) {
      const bucket = cellsByModel.get(cell.batteryModelId) ?? [];
      bucket.push(cell);
      cellsByModel.set(cell.batteryModelId, bucket);
    }
    const batteryConstraints = query.constraints.filter((item) => item.definitionId < 0 || batteryDefinitionById.get(item.definitionId)?.subject === "battery_model" || BATTERY_FIELDS.some((field) => field.id === item.definitionId));
    for (const model of models) {
      if (!query.includeArchived && model.lifecycle === "archived") continue;
      const hay = [model.manufacturer, model.model, model.chemistry, model.formFactor, model.notes].join(" ").toLowerCase();
      const modelMatchesText = !needle || hay.includes(needle);
      if (manufacturerNeedle && !model.manufacturer.toLowerCase().includes(manufacturerNeedle)) continue;
      if (query.packageNames.length > 0 && !query.packageNames.some((name) => name.trim().toLowerCase() === model.formFactor.trim().toLowerCase())) continue;
      if (query.chemistryNames.length > 0 && !query.chemistryNames.some((name) => name.trim().toLowerCase() === model.chemistry.trim().toLowerCase())) continue;
      const stored = batteryStoredValues(model, valuesByModel.get(model.id) ?? []);
      if (!matchesConstraints(batteryConstraints, stored, batteryDefinitionById)) continue;
      const specs: Record<number, string> = {};
      const numbers: Record<number, string> = {};
      for (const value of stored) {
        const definition = batteryDefinitionById.get(value.definitionId);
        if (!definition) continue;
        const shown = shownValue(definition.dataType, definition.unit ?? null, value);
        if (!shown) continue;
        specs[value.definitionId] = shown;
        if (definition.dataType === "number" && value.valueNumber) numbers[value.definitionId] = value.valueNumber;
      }
      const ownedCount = cellsByModel.get(model.id)?.length ?? 0;
      const owned = ownedCount > 0;
      if (query.stock === "in" && !owned) continue;
      if (query.stock === "out" && owned) continue;
      if (!passesQuantity(String(ownedCount), query.stockMin, query.stockMax)) continue;
      if (query.includeBatteryModels && modelMatchesText) {
        rows.push({
          id: model.id,
          kind: "model",
          href: `/batteries#model-${model.id}`,
          name: [model.manufacturer, model.model].filter(Boolean).join(" "),
          manufacturer: model.manufacturer,
          manufacturerPartNumber: model.model,
          category: "Battery model",
          onHand: String(ownedCount),
          imageUrl: lookupPackageThumb(batteryThumbs, model.formFactor),
          specs,
          numbers,
        });
      }
      if (query.includeBatteryCells) {
        for (const cell of cellsByModel.get(model.id) ?? []) {
          const cellHay = `${hay} ${cell.code} ${cell.notes}`.toLowerCase();
          if (needle && !cellHay.includes(needle)) continue;
          rows.push({
            id: cell.id,
            kind: "cell",
            href: `/batteries/${cell.id}`,
            name: cell.code,
            manufacturer: model.manufacturer,
            manufacturerPartNumber: model.model,
            category: `Cell · ${cell.status.replace(/_/g, " ")}`,
            onHand: "1",
            imageUrl: lookupPackageThumb(batteryThumbs, model.formFactor),
            specs,
            numbers,
          });
        }
      }
    }
  }

  rows = sortRows(rows, query.sort);
  const columnSources = [...definitions, ...batteryDefinitions, ...BATTERY_FIELDS];
  const columns: FinderColumn[] = columnSources
    .filter((definition) => rows.some((row) => row.specs[definition.id]))
    .sort((left, right) => specPlacement(left).sort - specPlacement(right).sort || left.label.localeCompare(right.label))
    .map((definition) => {
      const place = specPlacement(definition);
      return {
        id: definition.id,
        label: definition.label,
        unit: definition.unit,
        dataType: definition.dataType,
        code: definition.code,
        importance: place.importance,
        sort: place.sort,
      };
    });

  return { categories, definitions: visibleDefinitions, allDefinitions: definitions, batteryDefinitions, rows, columns };
}

function batteryStoredValues(
  model: {
    nominalVoltageV: string | null;
    nominalCapacityMah: string | null;
    maxChargeVoltageV: string | null;
    cutoffVoltageV: string | null;
    maxChargeCurrentA: string | null;
    maxDischargeCurrentA: string | null;
    chemistry: string;
    formFactor: string;
  },
  attributes: { attributeDefinitionId: number; valueNumber: string | null; valueText: string | null; valueBoolean: boolean | null }[],
) {
  const numeric: [number, string | null][] = [
    [-1, model.nominalVoltageV],
    [-2, model.nominalCapacityMah],
    [-3, model.maxChargeVoltageV],
    [-4, model.cutoffVoltageV],
    [-5, model.maxChargeCurrentA],
    [-6, model.maxDischargeCurrentA],
  ];
  const values: { definitionId: number; valueNumber: string | null; valueText: string | null; valueBoolean: boolean | null }[] = numeric
    .filter((entry): entry is [number, string] => Boolean(entry[1]))
    .map(([definitionId, valueNumber]) => ({ definitionId, valueNumber, valueText: null, valueBoolean: null }));
  if (model.chemistry) values.push({ definitionId: -7, valueNumber: null, valueText: model.chemistry, valueBoolean: null });
  if (model.formFactor) values.push({ definitionId: -8, valueNumber: null, valueText: model.formFactor, valueBoolean: null });
  for (const attribute of attributes) {
    values.push({
      definitionId: attribute.attributeDefinitionId,
      valueNumber: attribute.valueNumber,
      valueText: attribute.valueText,
      valueBoolean: attribute.valueBoolean,
    });
  }
  return values;
}

function matchesConstraints(
  constraints: FinderConstraint[],
  values: { definitionId: number; valueNumber: string | null; valueText: string | null; valueBoolean: boolean | null }[],
  definitionById: Map<number, { dataType: string }>,
) {
  for (const constraint of constraints) {
    const definition = definitionById.get(constraint.definitionId);
    if (!definition) continue;
    const active = constraint.min || constraint.max || constraint.text || constraint.enumValue || constraint.boolValue;
    if (!active) continue;
    const value = values.find((item) => item.definitionId === constraint.definitionId);
    if (!value) return false;
    if (definition.dataType === "number") {
      if (!value.valueNumber) return false;
      if (constraint.min && compareNumbers(value.valueNumber, constraint.min) < 0) return false;
      if (constraint.max && compareNumbers(value.valueNumber, constraint.max) > 0) return false;
    } else if (definition.dataType === "boolean") {
      const expected = constraint.boolValue === "yes";
      if (constraint.boolValue && value.valueBoolean !== expected) return false;
    } else if (constraint.enumValue) {
      if ((value.valueText ?? "").toLowerCase() !== constraint.enumValue.toLowerCase()) return false;
    } else if (constraint.text) {
      if (!(value.valueText ?? "").toLowerCase().includes(constraint.text.toLowerCase())) return false;
    }
  }
  return true;
}

function shownValue(
  dataType: string,
  unit: string | null,
  value: { valueNumber: string | null; valueText: string | null; valueBoolean: boolean | null },
) {
  if (dataType === "number") {
    if (!value.valueNumber) return "";
    return unit ? `${trimNumber(value.valueNumber)} ${unit}` : trimNumber(value.valueNumber);
  }
  if (dataType === "boolean") {
    if (value.valueBoolean === null) return "";
    return value.valueBoolean ? "Yes" : "No";
  }
  return value.valueText ?? "";
}

function trimNumber(value: string) {
  return value.replace(/(\.\d*?)0+$/, "$1").replace(/\.$/, "");
}

function sortRows(rows: FinderRow[], sort: string) {
  const spec = /^spec_(-?\d+)_(asc|desc)$/.exec(sort);
  const copy = [...rows];
  copy.sort((left, right) => {
    if (spec) {
      const id = Number(spec[1]);
      const direction = spec[2] === "asc" ? 1 : -1;
      const a = left.numbers[id];
      const b = right.numbers[id];
      if (a === undefined && b === undefined) return left.name.localeCompare(right.name);
      if (a === undefined) return 1;
      if (b === undefined) return -1;
      const compared = compareNumbers(a, b);
      return compared === 0 ? left.name.localeCompare(right.name) : compared * direction;
    }
    if (sort === "name_desc") return right.name.localeCompare(left.name);
    if (sort === "manufacturer") return left.manufacturer.localeCompare(right.manufacturer) || left.name.localeCompare(right.name);
    if (sort === "newest") return right.id - left.id;
    if (sort === "stock_desc" || sort === "stock_asc") {
      const compared = compareNumbers(left.onHand, right.onHand);
      const directed = sort === "stock_desc" ? -compared : compared;
      return directed === 0 ? left.name.localeCompare(right.name) : directed;
    }
    return left.name.localeCompare(right.name);
  });
  return copy;
}

export function isBaseSort(sort: string): sort is FinderSort {
  return BASE_SORTS.has(sort);
}
