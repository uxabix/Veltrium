import { z } from "zod";

export const lifecycleSchema = z.enum(["active", "archived"]);
export const projectStatusSchema = z.enum(["planning", "active", "completed", "archived"]);
export const batteryStatusSchema = z.enum(["stored", "in_service", "retired"]);
export const attributeTypeSchema = z.enum(["number", "text", "boolean", "enum"]);
export const attributeSubjectSchema = z.enum(["component", "battery_model"]);
export const movementKindSchema = z.enum(["receive", "consume", "move", "adjust"]);
export const testKindSchema = z.enum(["voltage", "internal_resistance", "capacity", "custom"]);
export const filterOperatorSchema = z.enum(["eq", "gte", "lte", "range", "contains"]);
export const catalogSortSchema = z.enum(["name_asc", "name_desc", "manufacturer", "newest", "stock_asc", "stock_desc"]);

const optionalText = z.string().trim().optional().transform((value) => value ?? "");
const requiredText = z.string().trim().min(1, "This field is required.");
const optionalUrl = z
  .string()
  .trim()
  .optional()
  .transform((value) => (value ? value : null))
  .refine((value) => value === null || /^https?:\/\//i.test(value), "Enter an http or https URL.");

const positiveNumber = z
  .string()
  .trim()
  .min(1, "Enter a number.")
  .refine((value) => /^-?\d+(\.\d+)?$/.test(value), "Enter a plain decimal number.");

export const componentInputSchema = z.object({
  categoryId: z.string().trim().optional().transform((value) => (value ? Number(value) : null)),
  manufacturer: optionalText,
  manufacturerPartNumber: optionalText,
  name: requiredText,
  description: optionalText,
  datasheetUrl: optionalUrl,
  imageUrl: optionalUrl,
  notes: optionalText,
  supplierName: optionalText,
  supplierUrl: optionalUrl,
  supplierPartNumber: optionalText,
  lifecycle: lifecycleSchema.default("active"),
  accentOn: z.string().optional(),
  accentColor: z.string().trim().optional(),
  version: z.coerce.number().int().positive().optional(),
});

export const attributeDefinitionSchema = z.object({
  code: z
    .string()
    .trim()
    .regex(/^[a-z][a-z0-9_]*$/, "Use a lowercase code such as voltage_rating."),
  label: requiredText,
  dataType: attributeTypeSchema,
  unit: z.string().trim().optional().transform((value) => value || null),
  categoryId: z.string().trim().optional().transform((value) => (value ? Number(value) : null)),
  subject: attributeSubjectSchema.default("component"),
  options: z
    .string()
    .optional()
    .transform((value) =>
      (value ?? "")
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean),
    ),
});

export const locationInputSchema = z.object({
  name: requiredText,
  description: optionalText,
  parentId: z.string().trim().optional().transform((value) => (value ? Number(value) : null)),
  version: z.coerce.number().int().positive().optional(),
});

export const movementInputSchema = z.object({
  kind: movementKindSchema,
  componentId: z.coerce.number().int().positive(),
  fromLocationId: z.string().trim().optional().transform((value) => (value ? Number(value) : null)),
  toLocationId: z.string().trim().optional().transform((value) => (value ? Number(value) : null)),
  quantity: positiveNumber,
  unit: z.string().trim().optional().transform((value) => value || "pcs"),
  note: optionalText,
  fromVersion: z.string().trim().optional().transform((value) => (value ? Number(value) : undefined)),
  toVersion: z.string().trim().optional().transform((value) => (value ? Number(value) : undefined)),
  minimumQuantity: z.string().trim().optional(),
});

export const physicalItemSchema = z.object({
  label: requiredText,
  componentId: z.string().trim().optional().transform((value) => (value ? Number(value) : null)),
  locationId: z.string().trim().optional().transform((value) => (value ? Number(value) : null)),
  serialNumber: z.string().trim().optional().transform((value) => value || null),
  notes: optionalText,
  lifecycle: lifecycleSchema.default("active"),
  version: z.coerce.number().int().positive().optional(),
});

const optionalDecimal = z
  .string()
  .trim()
  .optional()
  .transform((value) => (value ? value : null))
  .refine((value) => value === null || /^-?\d+(\.\d+)?$/.test(value), "Enter a plain decimal number.");

export const batteryModelSchema = z.object({
  manufacturer: optionalText,
  model: requiredText,
  chemistry: optionalText,
  formFactor: optionalText,
  nominalVoltageV: optionalDecimal,
  nominalCapacityMah: optionalDecimal,
  maxChargeVoltageV: optionalDecimal,
  cutoffVoltageV: optionalDecimal,
  maxChargeCurrentA: optionalDecimal,
  maxDischargeCurrentA: optionalDecimal,
  notes: optionalText,
  lifecycle: lifecycleSchema.default("active"),
  version: z.coerce.number().int().positive().optional(),
});

export const batterySchema = z.object({
  batteryModelId: z.coerce.number().int().positive(),
  locationId: z.string().trim().optional().transform((value) => (value ? Number(value) : null)),
  code: requiredText,
  status: batteryStatusSchema.default("stored"),
  acquiredOn: z.string().trim().optional().transform((value) => value || null),
  source: optionalText,
  photoUrl: optionalUrl,
  packGroup: optionalText,
  packId: z.string().trim().optional().transform((value) => (value ? Number(value) : null)),
  newPackName: optionalText,
  notes: optionalText,
  accentOn: z.string().optional(),
  accentColor: z.string().trim().optional(),
  version: z.coerce.number().int().positive().optional(),
});

export const batteryTestSchema = z.object({
  batteryId: z.coerce.number().int().positive(),
  testedAt: z.string().trim().min(1, "Enter the date and time of the test."),
  kind: testKindSchema,
  voltageV: optionalDecimal,
  internalResistanceMohm: optionalDecimal,
  capacityMah: optionalDecimal,
  customLabel: z.string().trim().optional().transform((value) => value || null),
  customValue: optionalDecimal,
  customUnit: z.string().trim().optional().transform((value) => value || null),
  equipment: optionalText,
  instrumentIds: z.array(z.coerce.number().int().positive()).optional().default([]),
  newInstrument: optionalText,
  method: optionalText,
  conditions: optionalText,
  temperatureC: optionalDecimal,
  energyWh: optionalDecimal,
  dischargeCurrentA: optionalDecimal,
  startingVoltageV: optionalDecimal,
  cutoffVoltageV: optionalDecimal,
  durationMinutes: optionalDecimal,
  attachmentUrl: optionalUrl,
  attachmentCsv: optionalText,
  notes: optionalText,
});

const optionalDate = z.string().trim().optional().transform((value) => value || null);
const checkbox = z
  .string()
  .optional()
  .transform((value) => value === "yes" || value === "true" || value === "on");

export const projectSchema = z.object({
  name: requiredText,
  summary: optionalText,
  notes: optionalText,
  status: projectStatusSchema.default("planning"),
  startedOn: optionalDate,
  dueOn: optionalDate,
  version: z.coerce.number().int().positive().optional(),
});

export const bomLineSchema = z.object({
  projectId: z.coerce.number().int().positive(),
  componentId: z.coerce.number().int().positive(),
  quantityRequired: positiveNumber.refine((value) => Number(value) > 0, "Quantity must be greater than zero."),
  referenceDesignators: optionalText,
  partValue: optionalText,
  footprint: optionalText,
  notes: optionalText,
  optional: checkbox,
  version: z.coerce.number().int().positive().optional(),
});

export const projectMaterialSchema = z.object({
  projectId: z.coerce.number().int().positive(),
  componentId: z.coerce.number().int().positive(),
  bomLineId: z.string().trim().optional().transform((value) => (value ? Number(value) : null)),
  quantity: positiveNumber.refine((value) => Number(value) > 0, "Quantity must be greater than zero."),
  locationId: z.string().trim().optional().transform((value) => (value ? Number(value) : null)),
  note: optionalText,
});

export const catalogFilterSchema = z.object({
  q: z.string().trim().optional().default(""),
  categoryId: z.string().trim().optional().transform((value) => (value ? Number(value) : null)),
  attributeId: z.string().trim().optional().transform((value) => (value ? Number(value) : null)),
  operator: filterOperatorSchema.optional(),
  value: z.string().trim().optional().default(""),
  valueMax: z.string().trim().optional().default(""),
  attributeId2: z.string().trim().optional().transform((value) => (value ? Number(value) : null)),
  operator2: filterOperatorSchema.optional(),
  value2: z.string().trim().optional().default(""),
  valueMax2: z.string().trim().optional().default(""),
  sort: catalogSortSchema.optional().default("name_asc"),
  page: z.coerce.number().int().positive().optional().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).optional().default(25),
  includeArchived: z.boolean().optional().default(false),
});

export function fieldErrors(error: z.ZodError): string {
  return error.issues.map((issue) => issue.message).join(" ");
}
