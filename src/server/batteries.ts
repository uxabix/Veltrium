import { and, asc, desc, eq } from "drizzle-orm";
import type { AppDatabase } from "@/db/client";
import {
  attributeDefinitions,
  batteries,
  batteryModelAttributeValues,
  batteryModels,
  batteryTests,
  storageLocations,
} from "@/db/schema";
import { AppError, ConflictError } from "./errors";
import { listAttributeDefinitions, valuePayload } from "./catalog";
import { batteryModelSchema, batterySchema, batteryTestSchema } from "./validators";

export async function listBatteryModels(db: AppDatabase) {
  return db.select().from(batteryModels).orderBy(asc(batteryModels.manufacturer), asc(batteryModels.model));
}

export async function saveBatteryModel(db: AppDatabase, id: number | null, input: unknown) {
  const parsed = batteryModelSchema.parse(input);
  for (const value of [parsed.nominalVoltageV, parsed.nominalCapacityMah]) {
    if (value && !/^\d+(\.\d+)?$/.test(value)) throw new AppError("Voltage and capacity must be plain decimal numbers.");
  }
  const values = {
    manufacturer: parsed.manufacturer,
    model: parsed.model,
    chemistry: parsed.chemistry,
    formFactor: parsed.formFactor,
    nominalVoltageV: parsed.nominalVoltageV,
    nominalCapacityMah: parsed.nominalCapacityMah,
    notes: parsed.notes,
    lifecycle: parsed.lifecycle,
  };
  if (id) {
    if (!parsed.version) throw new AppError("Reload the page and try again.");
    const updated = await db
      .update(batteryModels)
      .set({ ...values, version: parsed.version + 1, updatedAt: new Date() })
      .where(and(eq(batteryModels.id, id), eq(batteryModels.version, parsed.version)))
      .returning();
    if (updated.length === 0) throw new ConflictError();
    return updated[0];
  }
  const created = await db.insert(batteryModels).values(values).returning();
  return created[0];
}

export async function listBatteries(db: AppDatabase) {
  return db
    .select({
      id: batteries.id,
      code: batteries.code,
      status: batteries.status,
      acquiredOn: batteries.acquiredOn,
      notes: batteries.notes,
      version: batteries.version,
      modelId: batteryModels.id,
      manufacturer: batteryModels.manufacturer,
      model: batteryModels.model,
      chemistry: batteryModels.chemistry,
      locationName: storageLocations.name,
    })
    .from(batteries)
    .innerJoin(batteryModels, eq(batteryModels.id, batteries.batteryModelId))
    .leftJoin(storageLocations, eq(storageLocations.id, batteries.locationId))
    .orderBy(asc(batteries.code));
}

export async function getBattery(db: AppDatabase, id: number) {
  const [battery] = await db
    .select({
      id: batteries.id,
      code: batteries.code,
      status: batteries.status,
      acquiredOn: batteries.acquiredOn,
      notes: batteries.notes,
      version: batteries.version,
      batteryModelId: batteries.batteryModelId,
      locationId: batteries.locationId,
      manufacturer: batteryModels.manufacturer,
      model: batteryModels.model,
      chemistry: batteryModels.chemistry,
      formFactor: batteryModels.formFactor,
      nominalVoltageV: batteryModels.nominalVoltageV,
      nominalCapacityMah: batteryModels.nominalCapacityMah,
      locationName: storageLocations.name,
    })
    .from(batteries)
    .innerJoin(batteryModels, eq(batteryModels.id, batteries.batteryModelId))
    .leftJoin(storageLocations, eq(storageLocations.id, batteries.locationId))
    .where(eq(batteries.id, id));
  if (!battery) return null;
  const tests = await db
    .select()
    .from(batteryTests)
    .where(eq(batteryTests.batteryId, id))
    .orderBy(desc(batteryTests.testedAt), desc(batteryTests.id));
  return { ...battery, tests };
}

export async function saveBattery(db: AppDatabase, id: number | null, input: unknown) {
  const parsed = batterySchema.parse(input);
  const values = {
    batteryModelId: parsed.batteryModelId,
    locationId: parsed.locationId,
    code: parsed.code,
    status: parsed.status,
    acquiredOn: parsed.acquiredOn,
    notes: parsed.notes,
  };
  if (id) {
    if (!parsed.version) throw new AppError("Reload the page and try again.");
    const updated = await db
      .update(batteries)
      .set({ ...values, version: parsed.version + 1, updatedAt: new Date() })
      .where(and(eq(batteries.id, id), eq(batteries.version, parsed.version)))
      .returning();
    if (updated.length === 0) throw new ConflictError();
    return updated[0];
  }
  const created = await db.insert(batteries).values(values).returning();
  return created[0];
}

export async function recordBatteryTest(db: AppDatabase, input: unknown) {
  const parsed = batteryTestSchema.parse(input);
  const testedAt = new Date(parsed.testedAt);
  if (Number.isNaN(testedAt.getTime())) throw new AppError("Enter a valid test date and time.");
  assertTestNumbers(parsed);
  const created = await db
    .insert(batteryTests)
    .values({
      batteryId: parsed.batteryId,
      testedAt,
      kind: parsed.kind,
      voltageV: parsed.kind === "voltage" ? parsed.voltageV : null,
      internalResistanceMohm: parsed.kind === "internal_resistance" ? parsed.internalResistanceMohm : null,
      capacityMah: parsed.kind === "capacity" ? parsed.capacityMah : null,
      customLabel: parsed.kind === "custom" ? parsed.customLabel : null,
      customValue: parsed.kind === "custom" ? parsed.customValue : null,
      customUnit: parsed.kind === "custom" ? parsed.customUnit : null,
      notes: parsed.notes,
    })
    .returning();
  return created[0];
}

function assertTestNumbers(parsed: {
  kind: string;
  voltageV: string | null;
  internalResistanceMohm: string | null;
  capacityMah: string | null;
  customLabel: string | null;
  customValue: string | null;
}) {
  const numeric = (value: string | null, label: string) => {
    if (!value || !/^-?\d+(\.\d+)?$/.test(value)) throw new AppError(`Enter ${label} as a plain decimal number.`);
  };
  if (parsed.kind === "voltage") numeric(parsed.voltageV, "voltage");
  if (parsed.kind === "internal_resistance") numeric(parsed.internalResistanceMohm, "internal resistance");
  if (parsed.kind === "capacity") numeric(parsed.capacityMah, "capacity");
  if (parsed.kind === "custom") {
    if (!parsed.customLabel) throw new AppError("Enter a label for the custom measurement.");
    numeric(parsed.customValue, "the custom measurement");
  }
}

export async function voidBatteryTest(db: AppDatabase, testId: number, reason: string) {
  const trimmed = reason.trim();
  if (!trimmed) throw new AppError("Enter a reason for voiding this test. The recorded numbers stay unchanged.");
  const updated = await db
    .update(batteryTests)
    .set({ voided: true, voidReason: trimmed })
    .where(and(eq(batteryTests.id, testId), eq(batteryTests.voided, false)))
    .returning();
  if (updated.length === 0) throw new AppError("That test is already voided or no longer exists.");
  return updated[0];
}

export async function saveBatteryModelAttributes(
  db: AppDatabase,
  modelId: number,
  version: number,
  entries: { definitionId: number; value: string }[],
) {
  const definitions = await listAttributeDefinitions(db, "battery_model");
  const byId = new Map(definitions.map((definition) => [definition.id, definition]));
  await db.transaction(async (tx) => {
    const bumped = await tx
      .update(batteryModels)
      .set({ version: version + 1, updatedAt: new Date() })
      .where(and(eq(batteryModels.id, modelId), eq(batteryModels.version, version)))
      .returning({ id: batteryModels.id });
    if (bumped.length === 0) throw new ConflictError();
    for (const entry of entries) {
      const definition = byId.get(entry.definitionId);
      if (!definition) throw new AppError("Unknown specification.");
      if (entry.value.trim() === "") {
        await tx
          .delete(batteryModelAttributeValues)
          .where(
            and(
              eq(batteryModelAttributeValues.batteryModelId, modelId),
              eq(batteryModelAttributeValues.attributeDefinitionId, definition.id),
            ),
          );
        continue;
      }
      const payload = valuePayload(definition.dataType as "number" | "text" | "boolean" | "enum", entry.value.trim(), definition.options.map((option) => option.value));
      await tx
        .insert(batteryModelAttributeValues)
        .values({ batteryModelId: modelId, attributeDefinitionId: definition.id, ...payload })
        .onConflictDoUpdate({
          target: [batteryModelAttributeValues.batteryModelId, batteryModelAttributeValues.attributeDefinitionId],
          set: payload,
        });
    }
  });
}

export async function listModelAttributes(db: AppDatabase, modelId: number) {
  return db
    .select({
      definitionId: attributeDefinitions.id,
      code: attributeDefinitions.code,
      valueNumber: batteryModelAttributeValues.valueNumber,
      valueText: batteryModelAttributeValues.valueText,
      valueBoolean: batteryModelAttributeValues.valueBoolean,
    })
    .from(batteryModelAttributeValues)
    .innerJoin(attributeDefinitions, eq(attributeDefinitions.id, batteryModelAttributeValues.attributeDefinitionId))
    .where(eq(batteryModelAttributeValues.batteryModelId, modelId));
}

export function formatTestValue(test: {
  kind: string;
  voltageV: string | null;
  internalResistanceMohm: string | null;
  capacityMah: string | null;
  customLabel: string | null;
  customValue: string | null;
  customUnit: string | null;
}) {
  if (test.kind === "voltage") return `${test.voltageV} V`;
  if (test.kind === "internal_resistance") return `${test.internalResistanceMohm} mΩ`;
  if (test.kind === "capacity") return `${test.capacityMah} mAh`;
  return `${test.customLabel}: ${test.customValue}${test.customUnit ? ` ${test.customUnit}` : ""}`;
}
