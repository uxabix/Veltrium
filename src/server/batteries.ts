import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";
import type { AppDatabase } from "@/db/client";
import {
  attributeDefinitions,
  batteries,
  batteryModelAttributeValues,
  batteryModels,
  batteryPacks,
  batteryPhotos,
  batteryTests,
  storageLocations,
} from "@/db/schema";
import { AppError, ConflictError } from "./errors";
import { listAttributeDefinitions, valuePayload } from "./catalog";
import { batteryModelSchema, batterySchema, batteryTestSchema } from "./validators";

export type BatteryTestRow = typeof batteryTests.$inferSelect;

export type BatteryTrendPoint = {
  id: number;
  dateIso: string;
  dateLabel: string;
  value: number;
  unit: string;
  equipment: string;
  method: string;
  conditions: string;
  temperatureC: string | null;
  voltageV: string | null;
  energyWh: string | null;
  dischargeCurrentA: string | null;
  cutoffVoltageV: string | null;
  conditionKey: string;
  matchesBaseline: boolean;
};

export async function listBatteryModels(db: AppDatabase) {
  return db.select().from(batteryModels).orderBy(asc(batteryModels.manufacturer), asc(batteryModels.model));
}

export async function saveBatteryModel(db: AppDatabase, id: number | null, input: unknown) {
  const parsed = batteryModelSchema.parse(input);
  const values = {
    manufacturer: parsed.manufacturer,
    model: parsed.model,
    chemistry: parsed.chemistry,
    formFactor: parsed.formFactor,
    nominalVoltageV: parsed.nominalVoltageV,
    nominalCapacityMah: parsed.nominalCapacityMah,
    maxChargeVoltageV: parsed.maxChargeVoltageV,
    cutoffVoltageV: parsed.cutoffVoltageV,
    maxChargeCurrentA: parsed.maxChargeCurrentA,
    maxDischargeCurrentA: parsed.maxDischargeCurrentA,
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
      source: batteries.source,
      photoUrl: batteries.photoUrl,
      packId: batteries.packId,
      packGroup: batteries.packGroup,
      baselineTestId: batteries.baselineTestId,
      notes: batteries.notes,
      version: batteries.version,
      modelId: batteryModels.id,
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
    .orderBy(asc(batteries.code));
}

export async function listBatteriesWithLatest(db: AppDatabase) {
  const cells = await listBatteries(db);
  if (cells.length === 0) return [];
  const allTests = await db
    .select()
    .from(batteryTests)
    .where(inArray(batteryTests.batteryId, cells.map((c) => c.id)))
    .orderBy(desc(batteryTests.testedAt), desc(batteryTests.id));

  const testsByBattery = new Map<number, BatteryTestRow[]>();
  for (const test of allTests) {
    const arr = testsByBattery.get(test.batteryId) ?? [];
    arr.push(test);
    testsByBattery.set(test.batteryId, arr);
  }

  return cells.map((cell) => {
    const tests = testsByBattery.get(cell.id) ?? [];
    const analytics = computeBatteryAnalytics(cell.baselineTestId, tests);
    return { ...cell, analytics };
  });
}

export async function getBattery(db: AppDatabase, id: number) {
  const [battery] = await db
    .select({
      id: batteries.id,
      code: batteries.code,
      status: batteries.status,
      acquiredOn: batteries.acquiredOn,
      source: batteries.source,
      photoUrl: batteries.photoUrl,
      packId: batteries.packId,
      packGroup: batteries.packGroup,
      baselineTestId: batteries.baselineTestId,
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
      maxChargeVoltageV: batteryModels.maxChargeVoltageV,
      cutoffVoltageV: batteryModels.cutoffVoltageV,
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
  const photos = await db
    .select()
    .from(batteryPhotos)
    .where(eq(batteryPhotos.batteryId, id))
    .orderBy(asc(batteryPhotos.id));
  return { ...battery, tests, photos };
}

export async function addBatteryPhoto(db: AppDatabase, batteryId: number, url: string, caption: string) {
  const trimmed = url.trim();
  if (!/^https?:\/\//i.test(trimmed)) throw new AppError("Enter an http or https photo URL.");
  const created = await db
    .insert(batteryPhotos)
    .values({ batteryId, url: trimmed, caption: caption.trim() })
    .returning();
  const photo = created[0];
  if (!photo) throw new AppError("The photo could not be saved.");
  await db
    .update(batteries)
    .set({ photoUrl: trimmed, updatedAt: new Date() })
    .where(and(eq(batteries.id, batteryId), sql`photo_url is null`));
  return photo;
}

export async function removeBatteryPhoto(db: AppDatabase, batteryId: number, photoId: number) {
  const removed = await db
    .delete(batteryPhotos)
    .where(and(eq(batteryPhotos.id, photoId), eq(batteryPhotos.batteryId, batteryId)))
    .returning();
  if (removed.length === 0) throw new AppError("That photo no longer exists.");
}

export async function listPacks(db: AppDatabase) {
  return db.select().from(batteryPacks).orderBy(asc(batteryPacks.name));
}

async function resolvePack(db: AppDatabase, packId: number | null, newPackName: string, packGroup: string) {
  const requestedName = newPackName.trim() || (!packId ? packGroup.trim() : "");
  if (requestedName) {
    const [existing] = await db.select().from(batteryPacks).where(eq(batteryPacks.name, requestedName));
    if (existing) return existing;
    const created = await db.insert(batteryPacks).values({ name: requestedName }).returning();
    return created[0] ?? null;
  }
  if (!packId) return null;
  const [existing] = await db.select().from(batteryPacks).where(eq(batteryPacks.id, packId));
  if (!existing) throw new AppError("That pack no longer exists.");
  return existing;
}

export async function saveBattery(db: AppDatabase, id: number | null, input: unknown) {
  const parsed = batterySchema.parse(input);
  const pack = await resolvePack(db, parsed.packId, parsed.newPackName, parsed.packGroup);
  const values = {
    batteryModelId: parsed.batteryModelId,
    locationId: parsed.locationId,
    code: parsed.code,
    status: parsed.status,
    acquiredOn: parsed.acquiredOn,
    source: parsed.source,
    photoUrl: parsed.photoUrl,
    packId: pack?.id ?? null,
    packGroup: pack?.name ?? "",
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

export async function setBaselineTest(db: AppDatabase, batteryId: number, testId: number | null) {
  if (testId !== null) {
    const [test] = await db
      .select()
      .from(batteryTests)
      .where(and(eq(batteryTests.id, testId), eq(batteryTests.batteryId, batteryId)));
    if (!test) throw new AppError("Baseline test not found for this cell.");
    if (test.voided) throw new AppError("A voided test cannot be used as a baseline.");
    if (test.kind !== "capacity") throw new AppError("Only capacity tests can be selected as a baseline.");
  }
  const updated = await db
    .update(batteries)
    .set({ baselineTestId: testId, updatedAt: new Date() })
    .where(eq(batteries.id, batteryId))
    .returning();
  if (updated.length === 0) throw new AppError("Battery cell not found.");
  return updated[0];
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
      voltageV: parsed.kind === "voltage" || parsed.kind === "internal_resistance" ? parsed.voltageV : null,
      internalResistanceMohm: parsed.kind === "internal_resistance" ? parsed.internalResistanceMohm : null,
      capacityMah: parsed.kind === "capacity" ? parsed.capacityMah : null,
      customLabel: parsed.kind === "custom" ? parsed.customLabel : null,
      customValue: parsed.kind === "custom" ? parsed.customValue : null,
      customUnit: parsed.kind === "custom" ? parsed.customUnit : null,
      equipment: parsed.equipment,
      method: parsed.method,
      conditions: parsed.conditions,
      temperatureC: parsed.temperatureC,
      energyWh: parsed.kind === "capacity" ? parsed.energyWh : null,
      dischargeCurrentA: parsed.kind === "capacity" ? parsed.dischargeCurrentA : null,
      startingVoltageV: parsed.kind === "capacity" ? parsed.startingVoltageV : null,
      cutoffVoltageV: parsed.kind === "capacity" ? parsed.cutoffVoltageV : null,
      durationMinutes: parsed.kind === "capacity" ? parsed.durationMinutes : null,
      attachmentUrl: parsed.attachmentUrl,
      attachmentCsv: parsed.attachmentCsv,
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

export function conditionSignature(test: {
  kind?: string;
  dischargeCurrentA: string | null;
  cutoffVoltageV: string | null;
  method: string;
  conditions: string;
  equipment?: string;
  voltageV?: string | null;
}): string {
  const equipment = (test.equipment ?? "").trim().toLowerCase();
  const method = test.method.trim().toLowerCase();
  const conditions = test.conditions.trim().toLowerCase();
  if (test.kind === "internal_resistance") {
    const voltage = test.voltageV ? `${Number(test.voltageV).toFixed(2)}V` : "";
    return [equipment, method, voltage, conditions].filter(Boolean).join("|") || "unspecified";
  }
  if (test.kind === "voltage") {
    return [equipment, method, conditions].filter(Boolean).join("|") || "unspecified";
  }
  const parts = [
    test.dischargeCurrentA ? `I=${Number(test.dischargeCurrentA)}A` : "",
    test.cutoffVoltageV ? `Vcut=${Number(test.cutoffVoltageV)}V` : "",
    equipment,
    method,
    conditions,
  ].filter(Boolean);
  return parts.join("|") || "unspecified";
}

export function computeBatteryAnalytics(
  savedBaselineTestId: number | null,
  testsDesc: BatteryTestRow[],
  overrideBaselineId?: number | null,
) {
  const validDesc = testsDesc.filter((t) => !t.voided);
  const validAsc = [...validDesc].reverse();

  const latestVoltage = validDesc.find((t) => t.kind === "voltage" && t.voltageV !== null) ?? null;
  const latestIr = validDesc.find((t) => t.kind === "internal_resistance" && t.internalResistanceMohm !== null) ?? null;
  const capacityDesc = validDesc.filter((t) => t.kind === "capacity" && t.capacityMah !== null);
  const capacityAsc = [...capacityDesc].reverse();
  const latestCapacity = capacityDesc[0] ?? null;

  const requestedBaselineId = overrideBaselineId ?? savedBaselineTestId;
  const baselineTest =
    (requestedBaselineId ? capacityDesc.find((t) => t.id === requestedBaselineId) : undefined) ??
    capacityAsc[0] ??
    null;

  const baselineSig = baselineTest ? conditionSignature(baselineTest) : null;
  const latestSig = latestCapacity ? conditionSignature(latestCapacity) : null;
  const conditionsMatch =
    baselineTest && latestCapacity ? baselineSig === latestSig : true;

  const distinctCapacityConditions = new Set(capacityAsc.map((t) => conditionSignature(t))).size;
  const distinctIrConditions = new Set(
    validAsc.filter((t) => t.kind === "internal_resistance").map((t) => conditionSignature(t)),
  ).size;

  let retentionPct: number | null = null;
  if (baselineTest?.capacityMah && latestCapacity?.capacityMah) {
    const baseNum = Number(baselineTest.capacityMah);
    const latestNum = Number(latestCapacity.capacityMah);
    if (baseNum > 0) {
      retentionPct = Math.round((latestNum / baseNum) * 1000) / 10;
    }
  }

  const toPoint = (t: BatteryTestRow, value: number, unit: string): BatteryTrendPoint => {
    const sig = conditionSignature(t);
    return {
      id: t.id,
      dateIso: t.testedAt.toISOString(),
      dateLabel: t.testedAt.toISOString().slice(0, 10),
      value,
      unit,
      equipment: t.equipment,
      method: t.method,
      conditions: t.conditions,
      temperatureC: t.temperatureC,
      voltageV: t.voltageV,
      energyWh: t.energyWh,
      dischargeCurrentA: t.dischargeCurrentA,
      cutoffVoltageV: t.cutoffVoltageV,
      conditionKey: sig,
      matchesBaseline: t.kind === "capacity" ? (baselineSig ? sig === baselineSig : true) : true,
    };
  };

  const capacitySeries = capacityAsc.map((t) => toPoint(t, Number(t.capacityMah), "mAh"));
  const irSeries = validAsc
    .filter((t) => t.kind === "internal_resistance" && t.internalResistanceMohm !== null)
    .map((t) => toPoint(t, Number(t.internalResistanceMohm), "mΩ"));
  const voltageSeries = validAsc
    .filter((t) => t.kind === "voltage" && t.voltageV !== null)
    .map((t) => toPoint(t, Number(t.voltageV), "V"));

  return {
    totalValidTests: validDesc.length,
    latestVoltage,
    latestIr,
    latestCapacity,
    baselineTest,
    retentionPct,
    conditionsMatch,
    hasMixedCapacityConditions: distinctCapacityConditions > 1,
    hasMixedIrConditions: distinctIrConditions > 1,
    capacityTests: capacityDesc,
    capacitySeries,
    irSeries,
    voltageSeries,
  };
}

export async function getBatteriesForCompare(db: AppDatabase, ids: number[]) {
  const uniqueIds = [...new Set(ids.filter((id) => Number.isInteger(id) && id > 0))].slice(0, 10);
  if (uniqueIds.length === 0) return [];
  const items = await Promise.all(uniqueIds.map((id) => getBattery(db, id)));
  return items
    .filter((item): item is NonNullable<typeof item> => item !== null)
    .map((item) => ({
      ...item,
      analytics: computeBatteryAnalytics(item.baselineTestId, item.tests),
    }));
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
      const payload = valuePayload(
        definition.dataType as "number" | "text" | "boolean" | "enum",
        entry.value.trim(),
        definition.options.map((option) => option.value),
      );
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
  energyWh: string | null;
  customLabel: string | null;
  customValue: string | null;
  customUnit: string | null;
}) {
  if (test.kind === "voltage") return `${test.voltageV} V`;
  if (test.kind === "internal_resistance") {
    return test.voltageV ? `${test.internalResistanceMohm} mΩ @ ${test.voltageV} V` : `${test.internalResistanceMohm} mΩ`;
  }
  if (test.kind === "capacity") {
    return test.energyWh ? `${test.capacityMah} mAh (${test.energyWh} Wh)` : `${test.capacityMah} mAh`;
  }
  return `${test.customLabel}: ${test.customValue}${test.customUnit ? ` ${test.customUnit}` : ""}`;
}

export function formatTestConditions(test: {
  equipment: string;
  method: string;
  conditions: string;
  temperatureC: string | null;
  dischargeCurrentA: string | null;
  startingVoltageV: string | null;
  cutoffVoltageV: string | null;
  durationMinutes: string | null;
}) {
  const parts: string[] = [];
  if (test.equipment) parts.push(test.equipment);
  if (test.method) parts.push(test.method);
  if (test.dischargeCurrentA) parts.push(`${test.dischargeCurrentA} A`);
  if (test.startingVoltageV && test.cutoffVoltageV) {
    parts.push(`${test.startingVoltageV}→${test.cutoffVoltageV} V`);
  } else if (test.cutoffVoltageV) {
    parts.push(`cutoff ${test.cutoffVoltageV} V`);
  }
  if (test.durationMinutes) parts.push(`${test.durationMinutes} min`);
  if (test.temperatureC) parts.push(`${test.temperatureC} °C`);
  if (test.conditions) parts.push(test.conditions);
  return parts.join(" · ");
}
