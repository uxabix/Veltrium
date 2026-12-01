import { eq, sql } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { createEphemeralDatabase } from "@/db/client";
import { applyMigrations } from "@/db/migrate";
import { attributeDefinitions, batteryTests, componentCategories, components, packageProfiles, projectMaterialEvents, stockLots } from "@/db/schema";
import { computeBatteryAnalytics, getBatteriesForCompare, getBattery, recordBatteryTest, saveBattery, saveBatteryModel, setBaselineTest, voidBatteryTest } from "@/server/batteries";
import { searchComponents, searchComponentsPaged, createCategory, createComponent, deleteComponent, getComponentsForCompare, saveComponentAttributes } from "@/server/catalog";
import { applyStockMovement, createLocation, listMovements, listStock, listStockForComponent, setMinimumQuantity, updateLocation } from "@/server/inventory";
import { addNumbers, floorDivide, percentRatio } from "@/server/numeric";
import { allocateToProject, assembliesBuildable, consumeForProject, getProject, saveBomLine, saveProject } from "@/server/projects";
import { buildSnapshot, importRecords, previewRecords, snapshotToJson } from "@/server/transfer";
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
    expect(percentRatio("3010", "3428")).toBe(87.8);
  });
});

describe("stock ledger", () => {
  it("receives, consumes, and refuses a negative balance or a stale version", async () => {
    const db = await database();
    const [category] = await db
      .select()
      .from(componentCategories)
      .where(eq(componentCategories.name, "Resistors"));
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
    const restored = await db.select().from(batteryTests);
    expect(restored).toHaveLength(1);
    expect(restored[0]?.voltageV).toBe("9.99");
  });
});

describe("specification search", () => {
  it("filters components by a numeric attribute", async () => {
    const db = await database();
    const [category] = await db
      .select()
      .from(componentCategories)
      .where(eq(componentCategories.name, "Resistors"));
    const [resistance] = await db
      .select()
      .from(attributeDefinitions)
      .where(eq(attributeDefinitions.code, "resistance"));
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

describe("snapshot replace", () => {
  it("round-trips the lab and drops records missing from the file", async () => {
    const db = await database();
    const before = await buildSnapshot(db);
    const packageCount = before.packageProfiles.length;
    expect(packageCount).toBeGreaterThan(0);
    const [category] = await db.select().from(componentCategories).where(eq(componentCategories.name, "Resistors"));
    const component = await createComponent(db, {
      categoryId: String(category?.id ?? ""),
      manufacturer: "Yageo",
      manufacturerPartNumber: "GONE-1",
      name: "Removed later",
      description: "",
      datasheetUrl: "",
      imageUrl: "https://example.com/gone.png",
      lifecycle: "active",
    });
    if (!component) throw new Error("setup failed");
    const snapshot = await buildSnapshot(db);
    const kept = snapshot.components.find((row) => row.manufacturerPartNumber === "GONE-1");
    expect(kept?.imageUrl).toBe("https://example.com/gone.png");
    snapshot.components = snapshot.components.filter((row) => row.manufacturerPartNumber !== "GONE-1");
    await importRecords(db, "snapshot", snapshotToJson(snapshot));
    const rows = await db.select().from(components);
    expect(rows.map((row) => row.manufacturerPartNumber)).not.toContain("GONE-1");
    const packages = await db.select().from(packageProfiles);
    expect(packages).toHaveLength(packageCount);
    const preview = await buildSnapshot(db);
    preview.components = [];
    const report = await previewRecords(db, "snapshot", snapshotToJson(preview));
    expect(report.notes[0]).toMatch(/Replaced the lab/);
    expect(await db.select().from(packageProfiles)).toHaveLength(packageCount);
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

describe("catalog enhancements", () => {
  it("supports subcategories, ranges, sorting, pagination, duplicate check, delete, and compare", async () => {
    const db = await database();
    const [resistors] = await db
      .select()
      .from(componentCategories)
      .where(eq(componentCategories.name, "Resistors"));
    const [resistance] = await db
      .select()
      .from(attributeDefinitions)
      .where(eq(attributeDefinitions.code, "resistance"));
    const [resPower] = await db
      .select()
      .from(attributeDefinitions)
      .where(eq(attributeDefinitions.code, "res_power"));
    if (!resistors || !resistance || !resPower) throw new Error("setup failed");

    const smdRes = await createCategory(db, "SMD Resistors", "Surface-mount resistors", resistors.id);
    if (!smdRes) throw new Error("subcategory failed");

    const r1 = await createComponent(db, {
      categoryId: String(smdRes.id),
      manufacturer: "Yageo",
      manufacturerPartNumber: "RC0603-1K",
      name: "1 kΩ 0.1 W",
      description: "",
      datasheetUrl: "",
      imageUrl: "https://example.com/r1.png",
      notes: "Test note",
      supplierName: "LCSC",
      supplierUrl: "https://lcsc.com/",
      supplierPartNumber: "C1234",
      lifecycle: "active",
    });
    const r2 = await createComponent(db, {
      categoryId: String(smdRes.id),
      manufacturer: "Vishay",
      manufacturerPartNumber: "CRCW-4K7",
      name: "4.7 kΩ 0.25 W",
      description: "",
      datasheetUrl: "",
      lifecycle: "active",
    });
    const r3 = await createComponent(db, {
      categoryId: String(resistors.id),
      manufacturer: "Yageo",
      manufacturerPartNumber: "MFR-100K",
      name: "100 kΩ 0.6 W",
      description: "",
      datasheetUrl: "",
      lifecycle: "active",
    });
    if (!r1 || !r2 || !r3) throw new Error("create failed");

    await saveComponentAttributes(db, r1.id, r1.version, [
      { definitionId: resistance.id, value: "1000" },
      { definitionId: resPower.id, value: "0.1" },
    ]);
    await saveComponentAttributes(db, r2.id, r2.version, [
      { definitionId: resistance.id, value: "4700" },
      { definitionId: resPower.id, value: "0.25" },
    ]);
    await saveComponentAttributes(db, r3.id, r3.version, [
      { definitionId: resistance.id, value: "100000" },
      { definitionId: resPower.id, value: "0.6" },
    ]);

    // Duplicate detection
    await expect(
      createComponent(db, {
        categoryId: String(smdRes.id),
        manufacturer: "yageo",
        manufacturerPartNumber: "rc0603-1k",
        name: "Duplicate",
        description: "",
        datasheetUrl: "",
        lifecycle: "active",
      }),
    ).rejects.toThrow(/already exists/i);

    // Parent category search includes subcategory + range filter + sorting + pagination
    const paged = await searchComponentsPaged(db, {
      q: "",
      categoryId: resistors.id,
      attributeId: resistance.id,
      operator: "range",
      value: "500",
      valueMax: "10000",
      sort: "name_desc",
      page: 1,
      pageSize: 1,
      includeArchived: false,
    });
    expect(paged.total).toBe(2);
    expect(paged.totalPages).toBe(2);
    expect(paged.rows.map((r) => r.manufacturerPartNumber)).toEqual(["CRCW-4K7"]);

    // Compare
    const cmp = await getComponentsForCompare(db, [r1.id, r2.id]);
    expect(cmp.items).toHaveLength(2);
    expect(cmp.attributes.some((a) => a.id === resistance.id)).toBe(true);

    // Delete unreferenced component
    await deleteComponent(db, r3.id);
    const afterDelete = await getComponentsForCompare(db, [r3.id]);
    expect(afterDelete.items).toHaveLength(0);

    // Delete referenced component fails cleanly
    const loc = await createLocation(db, { name: "Bin 1", description: "", parentId: "" });
    if (!loc) throw new Error("loc failed");
    await applyStockMovement(db, {
      kind: "receive",
      componentId: String(r1.id),
      toLocationId: String(loc.id),
      quantity: "5",
      note: "",
    });
    await expect(deleteComponent(db, r1.id)).rejects.toThrow(/referenced/i);
  });
});

describe("inventory enhancements", () => {
  it("tracks units, moves between nested locations, adjusts, checks minimums, and prevents location cycles", async () => {
    const db = await database();
    const [resistors] = await db
      .select()
      .from(componentCategories)
      .where(eq(componentCategories.name, "Resistors"));
    const part = await createComponent(db, {
      categoryId: String(resistors?.id ?? ""),
      manufacturer: "Yageo",
      manufacturerPartNumber: "WIRE-22AWG",
      name: "22 AWG hookup wire",
      description: "",
      datasheetUrl: "",
      lifecycle: "active",
    });
    const room = await createLocation(db, { name: "Lab Room", description: "", parentId: "" });
    const cabinet = await createLocation(db, { name: "Cabinet 1", description: "", parentId: String(room?.id) });
    const drawer = await createLocation(db, { name: "Drawer 2", description: "", parentId: String(cabinet?.id) });
    if (!part || !room || !cabinet || !drawer) throw new Error("setup failed");

    // Location cycle prevention
    await expect(
      updateLocation(db, room.id, { name: "Lab Room", description: "", parentId: String(drawer.id), version: room.version }),
    ).rejects.toThrow(/inside itself|loop/i);

    // Receive with unit
    await applyStockMovement(db, {
      kind: "receive",
      componentId: String(part.id),
      toLocationId: String(cabinet.id),
      quantity: "25.5",
      unit: "m",
      note: "spool 1",
    });

    // Move part of stock to nested drawer
    await applyStockMovement(db, {
      kind: "move",
      componentId: String(part.id),
      fromLocationId: String(cabinet.id),
      toLocationId: String(drawer.id),
      quantity: "10",
      unit: "m",
      note: "bench spool",
    });

    // Adjust in drawer
    await applyStockMovement(db, {
      kind: "adjust",
      componentId: String(part.id),
      toLocationId: String(drawer.id),
      quantity: "-2.5",
      unit: "m",
      note: "cut off",
    });
    await expect(
      applyStockMovement(db, {
        kind: "adjust",
        componentId: String(part.id),
        toLocationId: String(drawer.id),
        quantity: "0",
        unit: "m",
        note: "zero",
      }),
    ).rejects.toThrow(/zero/i);

    // Filter by parent room includes cabinet and drawer
    const inRoom = await listStock(db, { locationId: room.id });
    expect(inRoom).toHaveLength(2);
    expect(inRoom[0]?.unit).toBe("m");

    // Set minimum quantity and verify low-stock indicator + filter
    const drawerLot = inRoom.find((l) => l.locationId === drawer.id)!;
    expect(drawerLot.quantity).toBe("7.5");
    await setMinimumQuantity(db, drawerLot.id, drawerLot.version, "10");

    const lowOnly = await listStock(db, { level: "low" });
    expect(lowOnly).toHaveLength(1);
    expect(lowOnly[0]?.stockLevel).toBe("low");
    expect(lowOnly[0]?.locationPath).toBe("Lab Room / Cabinet 1 / Drawer 2");

    // Total across locations
    const info = await listStockForComponent(db, part.id);
    expect(info.total).toBe("23");
    expect(info.unit).toBe("m");

    // Movement history includes from/to paths and unit
    const moves = await listMovements(db, 10);
    const moveRecord = moves.find((m) => m.kind === "move");
    expect(moveRecord?.fromLocationPath).toBe("Lab Room / Cabinet 1");
    expect(moveRecord?.toLocationPath).toBe("Lab Room / Cabinet 1 / Drawer 2");
    expect(moveRecord?.unit).toBe("m");
  });
});

describe("battery lab enhancements", () => {
  it("supports full test metrics, IR voltage, trigger protection, baseline retention, condition warnings, and comparison", async () => {
    const db = await database();
    const model = await saveBatteryModel(db, null, {
      manufacturer: "Molicel",
      model: "INR18650-P28A",
      chemistry: "NMC",
      formFactor: "18650",
      nominalVoltageV: "3.6",
      nominalCapacityMah: "2800",
      maxChargeVoltageV: "4.2",
      cutoffVoltageV: "2.5",
      maxChargeCurrentA: "6.0",
      maxDischargeCurrentA: "35.0",
      notes: "",
      lifecycle: "active",
    });
    if (!model) throw new Error("model failed");

    const cell1 = await saveBattery(db, null, {
      batteryModelId: String(model.id),
      code: "P28A-01",
      status: "in_service",
      acquiredOn: "2026-01-10",
      source: "NKON",
      photoUrl: "https://example.com/cell1.jpg",
      packGroup: "Pack-A",
      notes: "Cell 1",
    });
    const cell2 = await saveBattery(db, null, {
      batteryModelId: String(model.id),
      code: "P28A-02",
      status: "stored",
      acquiredOn: "2026-01-10",
      source: "NKON",
      packGroup: "Pack-A",
      notes: "Cell 2",
    });
    if (!cell1 || !cell2) throw new Error("cells failed");

    const baseCap = await recordBatteryTest(db, {
      batteryId: String(cell1.id),
      testedAt: "2026-01-15T10:00:00.000Z",
      kind: "capacity",
      capacityMah: "2800",
      energyWh: "10.08",
      dischargeCurrentA: "1.0",
      startingVoltageV: "4.20",
      cutoffVoltageV: "2.50",
      durationMinutes: "168",
      temperatureC: "24",
      equipment: "DL24",
      method: "CC discharge",
      conditions: "1A CC",
      attachmentCsv: "t,v\n0,4.2\n100,2.5",
      notes: "baseline",
    });
    if (!baseCap) throw new Error("baseCap failed");

    // Trigger protects new columns against updates
    await expect(
      db.update(batteryTests).set({ equipment: "Tampered" }).where(eq(batteryTests.id, baseCap.id)),
    ).rejects.toSatisfy((error: unknown) => /cannot be changed/i.test(errorMessage(error)));

    // Record IR test WITH measured voltage
    const ir = await recordBatteryTest(db, {
      batteryId: String(cell1.id),
      testedAt: "2026-01-16T10:00:00.000Z",
      kind: "internal_resistance",
      internalResistanceMohm: "12.4",
      voltageV: "3.85",
      temperatureC: "23",
      equipment: "YR1035+",
      method: "4-wire AC 1kHz",
      conditions: "Rested 24h",
      notes: "",
    });
    expect(ir?.voltageV).toBe("3.85");

    // Second capacity test at HIGHER current (different conditions!)
    const cap2 = await recordBatteryTest(db, {
      batteryId: String(cell1.id),
      testedAt: "2026-02-20T10:00:00.000Z",
      kind: "capacity",
      capacityMah: "2520",
      energyWh: "8.82",
      dischargeCurrentA: "5.0",
      startingVoltageV: "4.20",
      cutoffVoltageV: "2.50",
      durationMinutes: "30",
      temperatureC: "25",
      equipment: "DL24",
      method: "CC discharge",
      conditions: "5A CC",
      notes: "high-rate test",
    });
    if (!cap2) throw new Error("cap2 failed");

    // Third capacity test at 1A that gets voided — analytics must ignore it
    const badCap = await recordBatteryTest(db, {
      batteryId: String(cell1.id),
      testedAt: "2026-03-01T10:00:00.000Z",
      kind: "capacity",
      capacityMah: "1200",
      dischargeCurrentA: "1.0",
      cutoffVoltageV: "2.50",
      notes: "loose clip",
    });
    if (!badCap) throw new Error("badCap failed");
    await voidBatteryTest(db, badCap.id, "Alligator clip slipped");

    await setBaselineTest(db, cell1.id, baseCap.id);
    const full1 = await getBattery(db, cell1.id);
    if (!full1) throw new Error("getBattery failed");

    const analytics = computeBatteryAnalytics(full1.baselineTestId, full1.tests);
    expect(analytics.latestCapacity?.id).toBe(cap2.id);
    expect(analytics.retentionPct).toBe(90);
    expect(analytics.conditionsMatch).toBe(false);
    expect(analytics.hasMixedCapacityConditions).toBe(true);
    expect(analytics.latestIr?.voltageV).toBe("3.85");
    expect(analytics.capacitySeries).toHaveLength(2);

    // Compare cell1 and cell2
    await recordBatteryTest(db, {
      batteryId: String(cell2.id),
      testedAt: "2026-01-15T12:00:00.000Z",
      kind: "capacity",
      capacityMah: "2790",
      dischargeCurrentA: "1.0",
      cutoffVoltageV: "2.50",
      notes: "",
    });
    const compared = await getBatteriesForCompare(db, [cell1.id, cell2.id]);
    expect(compared).toHaveLength(2);
    expect(compared[0]?.analytics.retentionPct).toBe(90);
    expect(compared[1]?.analytics.retentionPct).toBe(100);
  });
});

describe("project BOM stock", () => {
  it("reserves without removing stock, consumes through the ledger, and ignores optional lines", async () => {
    const db = await database();
    expect(floorDivide("10", "2")).toBe(5);
    const component = await createComponent(db, {
      categoryId: "",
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
      note: "stock",
    });
    const project = await saveProject(db, null, { name: "Bench supply", summary: "A small supply", status: "active", startedOn: "2026-01-01" });
    const other = await saveProject(db, null, { name: "Other", summary: "", status: "planning" });
    if (!project || !other) throw new Error("project failed");
    await saveBomLine(db, null, {
      projectId: String(project.id),
      componentId: String(component.id),
      quantityRequired: "2",
      referenceDesignators: "R1, R2",
      partValue: "10k",
      footprint: "R_0805",
      optional: "",
    });
    await saveBomLine(db, null, {
      projectId: String(other.id),
      componentId: String(component.id),
      quantityRequired: "2",
      optional: "yes",
    });

    const before = await getProject(db, project.id);
    expect(before?.assemblies).toBe(5);
    const otherBefore = await getProject(db, other.id);
    expect(otherBefore?.assemblies).toBe(null);
    expect(assembliesBuildable([{ optional: true, quantityRequired: "100", available: "1" }, { optional: false, quantityRequired: "2", available: "10" }])).toBe(5);

    await allocateToProject(db, { projectId: String(other.id), componentId: String(component.id), quantity: "6", note: "hold" });
    const afterReserve = await getProject(db, project.id);
    expect(afterReserve?.assemblies).toBe(2);
    const stock = await listStock(db);
    expect(stock[0]?.quantity).toBe("10");

    await expect(
      allocateToProject(db, { projectId: String(project.id), componentId: String(component.id), quantity: "5", note: "too much" }),
    ).rejects.toThrow(/not free/i);

    const line = before?.lines[0];
    await consumeForProject(db, {
      projectId: String(project.id),
      componentId: String(component.id),
      bomLineId: line ? String(line.id) : "",
      locationId: String(location.id),
      quantity: "2",
      note: "built one",
    });
    const consumed = await listStock(db);
    expect(consumed[0]?.quantity).toBe("8");
    const otherAfter = await getProject(db, other.id);
    expect(otherAfter?.lines[0]?.reservedHere).toBe("6");

    await expect(db.delete(projectMaterialEvents)).rejects.toSatisfy((error: unknown) =>
      /cannot be changed or deleted/i.test(errorMessage(error)),
    );
  });
});
