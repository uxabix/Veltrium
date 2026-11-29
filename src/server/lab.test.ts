import { eq, sql } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { createEphemeralDatabase } from "@/db/client";
import { applyMigrations } from "@/db/migrate";
import { batteryTests, stockLots } from "@/db/schema";
import { saveBattery, saveBatteryModel, recordBatteryTest, voidBatteryTest } from "@/server/batteries";
import { searchComponents, createCategory, createComponent, createAttributeDefinition, saveComponentAttributes } from "@/server/catalog";
import { applyStockMovement, createLocation, listStock } from "@/server/inventory";
import { addNumbers } from "@/server/numeric";
import { buildSnapshot, importRecords, previewRecords, snapshotToJson } from "@/server/transfer";
import { components } from "@/db/schema";
import { ConflictError, errorMessage } from "@/server/errors";

async function database() {
  const db = await createEphemeralDatabase();
  await applyMigrations(db);
  return db;
}

describe("numeric quantities", () => {
  it("adds decimal quantities without binary floating point drift", () => {
    expect(addNumbers("0.1", "0.2")).toBe("0.3");
    expect(addNumbers("10", "-2.5")).toBe("7.5");
  });
});

describe("stock ledger", () => {
  it("receives, consumes, and refuses a negative balance or a stale version", async () => {
    const db = await database();
    const category = await createCategory(db, "Resistors", "");
    const component = await createComponent(db, {
      categoryId: String(category?.id ?? ""),
      manufacturer: "Yageo",
      manufacturerPartNumber: "RC0805FR-0710KL",
      name: "10 kΩ",
      description: "",
      datasheetUrl: "",
      lifecycle: "active",
    });
    const location = await createLocation(db, { name: "Drawer A", description: "", parentId: "" });
    if (!component || !location) throw new Error("setup failed");

    await applyStockMovement(db, {
      kind: "receive",
      componentId: String(component.id),
      toLocationId: String(location.id),
      quantity: "10",
      note: "initial",
    });
    await applyStockMovement(db, {
      kind: "consume",
      componentId: String(component.id),
      fromLocationId: String(location.id),
      quantity: "4",
      note: "build",
    });
    const [lot] = await listStock(db);
    expect(lot?.quantity).toBe("6");

    await expect(
      applyStockMovement(db, {
        kind: "consume",
        componentId: String(component.id),
        fromLocationId: String(location.id),
        quantity: "100",
        note: "too many",
      }),
    ).rejects.toThrow(/negative/i);

    await expect(
      applyStockMovement(db, {
        kind: "adjust",
        componentId: String(component.id),
        toLocationId: String(location.id),
        quantity: "-1",
        toVersion: "999",
        note: "stale",
      }),
    ).rejects.toBeInstanceOf(ConflictError);

    const after = await listStock(db);
    expect(after[0]?.quantity).toBe("6");

    await expect(db.delete(stockLots)).rejects.toThrow();
    await expect(db.execute(sql`delete from stock_movements`)).rejects.toSatisfy((error: unknown) =>
      /cannot be changed or deleted/i.test(errorMessage(error)),
    );
  });
});

describe("battery tests", () => {
  it("keeps recorded numbers and allows only a void", async () => {
    const db = await database();
    const model = await saveBatteryModel(db, null, {
      manufacturer: "Samsung SDI",
      model: "INR18650-35E",
      chemistry: "NMC",
      formFactor: "18650",
      nominalVoltageV: "3.6",
      nominalCapacityMah: "3500",
      notes: "",
      lifecycle: "active",
    });
    const cell = await saveBattery(db, null, {
      batteryModelId: String(model?.id),
      code: "CELL-1",
      status: "stored",
      locationId: "",
      acquiredOn: "",
      notes: "",
    });
    const test = await recordBatteryTest(db, {
      batteryId: String(cell?.id),
      testedAt: "2026-02-01T10:30:00.000Z",
      kind: "voltage",
      voltageV: "3.72",
      internalResistanceMohm: "",
      capacityMah: "",
      customLabel: "",
      customValue: "",
      customUnit: "",
      notes: "first reading",
    });
    if (!test) throw new Error("test missing");

    await expect(
      db.update(batteryTests).set({ voltageV: "1.00" }).where(eq(batteryTests.id, test.id)),
    ).rejects.toSatisfy((error: unknown) => /cannot be changed/i.test(errorMessage(error)));

    await voidBatteryTest(db, test.id, "Meter lead was loose.");
    const [stored] = await db.select().from(batteryTests).where(eq(batteryTests.id, test.id));
    expect(stored?.voltageV).toBe("3.72");
    expect(stored?.voided).toBe(true);

    await expect(db.delete(batteryTests)).rejects.toSatisfy((error: unknown) =>
      /cannot be deleted/i.test(errorMessage(error)),
    );

    const snapshot = await buildSnapshot(db);
    snapshot.batteryTests[0]!.voltageV = "9.99";
    await importRecords(db, "snapshot", snapshotToJson(snapshot));
    const [kept] = await db.select().from(batteryTests).where(eq(batteryTests.id, test.id));
    expect(kept?.voltageV).toBe("3.72");
  });
});

describe("specification search", () => {
  it("filters components by a numeric attribute", async () => {
    const db = await database();
    const category = await createCategory(db, "Resistors", "");
    const resistance = await createAttributeDefinition(db, {
      code: "resistance",
      label: "Resistance",
      dataType: "number",
      unit: "Ω",
      categoryId: String(category?.id ?? ""),
      subject: "component",
      options: "",
    });
    const low = await createComponent(db, {
      categoryId: String(category?.id ?? ""),
      manufacturer: "Yageo",
      manufacturerPartNumber: "R-1K",
      name: "1 kΩ",
      description: "",
      datasheetUrl: "",
      lifecycle: "active",
    });
    const high = await createComponent(db, {
      categoryId: String(category?.id ?? ""),
      manufacturer: "Yageo",
      manufacturerPartNumber: "R-10K",
      name: "10 kΩ",
      description: "",
      datasheetUrl: "",
      lifecycle: "active",
    });
    if (!resistance || !low || !high) throw new Error("setup failed");
    await saveComponentAttributes(db, low.id, low.version, [{ definitionId: resistance.id, value: "1000" }]);
    await saveComponentAttributes(db, high.id, high.version, [{ definitionId: resistance.id, value: "10000" }]);

    const matches = await searchComponents(db, {
      q: "",
      categoryId: null,
      attributeId: resistance.id,
      operator: "gte",
      value: "5000",
      includeArchived: false,
    });
    expect(matches.map((row) => row.manufacturerPartNumber)).toEqual(["R-10K"]);
  });
});

describe("import preview", () => {
  it("rolls back a reviewed import", async () => {
    const db = await database();
    const csv = "category,manufacturer,manufacturer_part_number,name,description,datasheet_url,lifecycle\nResistors,Yageo,PREVIEW-1,Preview resistor,,,,active\n";
    const report = await previewRecords(db, "components", csv);
    expect(report.created).toBeGreaterThan(0);
    const rows = await db.select().from(components);
    expect(rows).toHaveLength(0);
  });
});
