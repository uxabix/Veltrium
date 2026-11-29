import {
  bigint,
  boolean,
  check,
  date,
  index,
  integer,
  numeric,
  pgTable,
  text,
  timestamp,
  unique,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).notNull().defaultNow(),
  version: integer("version").notNull().default(1),
};

export const componentCategories = pgTable("component_categories", {
  id: bigint("id", { mode: "number" }).generatedAlwaysAsIdentity().primaryKey(),
  parentId: bigint("parent_id", { mode: "number" }),
  name: text("name").notNull(),
  description: text("description").notNull().default(""),
  ...timestamps,
});

export const components = pgTable(
  "components",
  {
    id: bigint("id", { mode: "number" }).generatedAlwaysAsIdentity().primaryKey(),
    categoryId: bigint("category_id", { mode: "number" }),
    manufacturer: text("manufacturer").notNull().default(""),
    manufacturerPartNumber: text("manufacturer_part_number").notNull().default(""),
    name: text("name").notNull(),
    description: text("description").notNull().default(""),
    datasheetUrl: text("datasheet_url"),
    imageUrl: text("image_url"),
    notes: text("notes").notNull().default(""),
    supplierName: text("supplier_name").notNull().default(""),
    supplierUrl: text("supplier_url"),
    supplierPartNumber: text("supplier_part_number").notNull().default(""),
    lifecycle: text("lifecycle").notNull().default("active"),
    ownerSubject: text("owner_subject"),
    ...timestamps,
  },
  (table) => [
    index("components_category_id_idx").on(table.categoryId),
    uniqueIndex("components_manufacturer_mpn_unique")
      .on(sql`lower(${table.manufacturer})`, sql`lower(${table.manufacturerPartNumber})`)
      .where(sql`${table.manufacturerPartNumber} <> ''`),
    check("components_lifecycle_check", sql`${table.lifecycle} in ('active', 'archived')`),
  ],
);

export const attributeDefinitions = pgTable("attribute_definitions", {
  id: bigint("id", { mode: "number" }).generatedAlwaysAsIdentity().primaryKey(),
  code: text("code").notNull().unique(),
  label: text("label").notNull(),
  dataType: text("data_type").notNull(),
  unit: text("unit"),
  categoryId: bigint("category_id", { mode: "number" }),
  subject: text("subject").notNull().default("component"),
  ...timestamps,
});

export const attributeEnumOptions = pgTable("attribute_enum_options", {
  id: bigint("id", { mode: "number" }).generatedAlwaysAsIdentity().primaryKey(),
  attributeDefinitionId: bigint("attribute_definition_id", { mode: "number" }).notNull(),
  value: text("value").notNull(),
  sortOrder: integer("sort_order").notNull().default(0),
});

export const componentAttributeValues = pgTable(
  "component_attribute_values",
  {
    id: bigint("id", { mode: "number" }).generatedAlwaysAsIdentity().primaryKey(),
    componentId: bigint("component_id", { mode: "number" }).notNull(),
    attributeDefinitionId: bigint("attribute_definition_id", { mode: "number" }).notNull(),
    valueNumber: numeric("value_number"),
    valueText: text("value_text"),
    valueBoolean: boolean("value_boolean"),
  },
  (table) => [
    unique("component_attribute_values_component_definition").on(table.componentId, table.attributeDefinitionId),
    index("component_attribute_values_number_idx").on(table.attributeDefinitionId, table.valueNumber),
    index("component_attribute_values_text_idx").on(table.attributeDefinitionId, table.valueText),
  ],
);

export const storageLocations = pgTable("storage_locations", {
  id: bigint("id", { mode: "number" }).generatedAlwaysAsIdentity().primaryKey(),
  parentId: bigint("parent_id", { mode: "number" }),
  name: text("name").notNull(),
  description: text("description").notNull().default(""),
  ownerSubject: text("owner_subject"),
  ...timestamps,
});

export const stockLots = pgTable(
  "stock_lots",
  {
    id: bigint("id", { mode: "number" }).generatedAlwaysAsIdentity().primaryKey(),
    componentId: bigint("component_id", { mode: "number" }).notNull(),
    locationId: bigint("location_id", { mode: "number" }).notNull(),
    quantity: numeric("quantity").notNull(),
    minimumQuantity: numeric("minimum_quantity").notNull().default("0"),
    unit: text("unit").notNull().default("pcs"),
    ...timestamps,
  },
  (table) => [unique("stock_lots_component_location").on(table.componentId, table.locationId)],
);

export const stockMovements = pgTable("stock_movements", {
  id: bigint("id", { mode: "number" }).generatedAlwaysAsIdentity().primaryKey(),
  kind: text("kind").notNull(),
  componentId: bigint("component_id", { mode: "number" }).notNull(),
  fromLocationId: bigint("from_location_id", { mode: "number" }),
  toLocationId: bigint("to_location_id", { mode: "number" }),
  quantity: numeric("quantity").notNull(),
  unit: text("unit").notNull().default("pcs"),
  note: text("note").notNull().default(""),
  createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).notNull().defaultNow(),
});

export const physicalItems = pgTable("physical_items", {
  id: bigint("id", { mode: "number" }).generatedAlwaysAsIdentity().primaryKey(),
  componentId: bigint("component_id", { mode: "number" }),
  locationId: bigint("location_id", { mode: "number" }),
  label: text("label").notNull(),
  serialNumber: text("serial_number"),
  notes: text("notes").notNull().default(""),
  lifecycle: text("lifecycle").notNull().default("active"),
  ...timestamps,
});

export const batteryModels = pgTable("battery_models", {
  id: bigint("id", { mode: "number" }).generatedAlwaysAsIdentity().primaryKey(),
  manufacturer: text("manufacturer").notNull().default(""),
  model: text("model").notNull(),
  chemistry: text("chemistry").notNull().default(""),
  formFactor: text("form_factor").notNull().default(""),
  nominalVoltageV: numeric("nominal_voltage_v"),
  nominalCapacityMah: numeric("nominal_capacity_mah"),
  notes: text("notes").notNull().default(""),
  lifecycle: text("lifecycle").notNull().default("active"),
  ...timestamps,
});

export const batteryModelAttributeValues = pgTable(
  "battery_model_attribute_values",
  {
    id: bigint("id", { mode: "number" }).generatedAlwaysAsIdentity().primaryKey(),
    batteryModelId: bigint("battery_model_id", { mode: "number" }).notNull(),
    attributeDefinitionId: bigint("attribute_definition_id", { mode: "number" }).notNull(),
    valueNumber: numeric("value_number"),
    valueText: text("value_text"),
    valueBoolean: boolean("value_boolean"),
  },
  (table) => [unique("battery_model_attribute_values_model_definition").on(table.batteryModelId, table.attributeDefinitionId)],
);

export const batteries = pgTable("batteries", {
  id: bigint("id", { mode: "number" }).generatedAlwaysAsIdentity().primaryKey(),
  batteryModelId: bigint("battery_model_id", { mode: "number" }).notNull(),
  locationId: bigint("location_id", { mode: "number" }),
  code: text("code").notNull(),
  status: text("status").notNull().default("stored"),
  acquiredOn: date("acquired_on"),
  notes: text("notes").notNull().default(""),
  ownerSubject: text("owner_subject"),
  ...timestamps,
});

export const batteryTests = pgTable("battery_tests", {
  id: bigint("id", { mode: "number" }).generatedAlwaysAsIdentity().primaryKey(),
  batteryId: bigint("battery_id", { mode: "number" }).notNull(),
  testedAt: timestamp("tested_at", { withTimezone: true, mode: "date" }).notNull(),
  kind: text("kind").notNull(),
  voltageV: numeric("voltage_v"),
  internalResistanceMohm: numeric("internal_resistance_mohm"),
  capacityMah: numeric("capacity_mah"),
  customLabel: text("custom_label"),
  customValue: numeric("custom_value"),
  customUnit: text("custom_unit"),
  notes: text("notes").notNull().default(""),
  voided: boolean("voided").notNull().default(false),
  voidReason: text("void_reason"),
  recordedAt: timestamp("recorded_at", { withTimezone: true, mode: "date" }).notNull().defaultNow(),
});

export const projects = pgTable("projects", {
  id: bigint("id", { mode: "number" }).generatedAlwaysAsIdentity().primaryKey(),
  name: text("name").notNull(),
  summary: text("summary").notNull().default(""),
  status: text("status").notNull().default("planning"),
  ownerSubject: text("owner_subject"),
  ...timestamps,
});

export const bomLines = pgTable(
  "bom_lines",
  {
    id: bigint("id", { mode: "number" }).generatedAlwaysAsIdentity().primaryKey(),
    projectId: bigint("project_id", { mode: "number" }).notNull(),
    componentId: bigint("component_id", { mode: "number" }).notNull(),
    quantityRequired: numeric("quantity_required").notNull(),
    referenceDesignators: text("reference_designators").notNull().default(""),
    notes: text("notes").notNull().default(""),
    ...timestamps,
  },
  (table) => [unique("bom_lines_project_component").on(table.projectId, table.componentId)],
);
