import { eq, sql } from "drizzle-orm";
import type { AppDatabase } from "@/db/client";
import { batteries, componentCategories, attributeDefinitions, storageLocations } from "@/db/schema";
import { createComponent, saveComponentAttributes } from "@/server/catalog";
import { applyStockMovement, createLocation, setMinimumQuantity, listStock } from "@/server/inventory";
import { recordBatteryTest, saveBattery, saveBatteryModel, setBaselineTest } from "@/server/batteries";
import { saveBomLine, saveProject } from "@/server/projects";

const exampleNote = "Example record included so the lab is not empty on first launch.";

export async function seedIfEmpty(db: AppDatabase) {
  const result = await db.execute(sql`select count(*)::int as count from components`);
  const rows = Array.isArray(result) ? result : result.rows;
  const count = Number(rows[0]?.count ?? 0);
  if (count > 0) return;

  const { hasAnyLabBackup } = await import("./lab-guard");
  if (hasAnyLabBackup()) return;

  // ── look up categories that were already created by the migration ──────────
  const allCategories = await db.select().from(componentCategories);
  const categoryByName = new Map(allCategories.map((c) => [c.name, c]));

  const resistors     = categoryByName.get("Resistors");
  const ceramicCaps   = categoryByName.get("Ceramic capacitors (MLCC)");
  const mcus          = categoryByName.get("Microcontrollers");
  const nMosfets      = categoryByName.get("MOSFETs (N-channel)");
  const opAmps        = categoryByName.get("Op-amps");
  const nBjts         = categoryByName.get("BJTs (NPN)");
  const schottky      = categoryByName.get("Schottky diodes");
  const ldos          = categoryByName.get("Voltage regulators (linear)");

  // ── look up attribute definitions created by the migration ────────────────
  const allDefs = await db.select().from(attributeDefinitions);
  const defByCode = new Map(allDefs.map((d) => [d.code, d]));

  // ── example components ────────────────────────────────────────────────────
  const resistor = resistors
    ? await createComponent(db, {
        categoryId: String(resistors.id),
        manufacturer: "Yageo",
        manufacturerPartNumber: "RC0805FR-0710KL",
        name: "10 kΩ 1% 125 mW thick-film resistor",
        description: exampleNote,
        datasheetUrl: "https://www.yageo.com/upload/media/product/products/datasheet/rchip/PYu-RC_Group_51_RoHS_L_12.pdf",
        lifecycle: "active",
      })
    : null;

  const capacitor = ceramicCaps
    ? await createComponent(db, {
        categoryId: String(ceramicCaps.id),
        manufacturer: "Samsung Electro-Mechanics",
        manufacturerPartNumber: "CL21A106KOQNNNE",
        name: "10 µF 16 V X5R 0805 MLCC",
        description: exampleNote,
        datasheetUrl: "https://www.samsungsem.com/",
        lifecycle: "active",
      })
    : null;

  const mcu = mcus
    ? await createComponent(db, {
        categoryId: String(mcus.id),
        manufacturer: "Microchip",
        manufacturerPartNumber: "ATMEGA328P-AU",
        name: "ATmega328P-AU 8-bit AVR MCU",
        description: exampleNote,
        datasheetUrl: "https://ww1.microchip.com/downloads/en/DeviceDoc/Atmel-7810-Automotive-Microcontrollers-ATmega328P_Datasheet.pdf",
        lifecycle: "active",
      })
    : null;

  const mosfet = nMosfets
    ? await createComponent(db, {
        categoryId: String(nMosfets.id),
        manufacturer: "Infineon",
        manufacturerPartNumber: "IRLZ44NPBF",
        name: "IRLZ44N 55 V 47 A N-ch MOSFET (logic-level gate)",
        description: exampleNote,
        datasheetUrl: "https://www.infineon.com/dgdl/irlz44npbf.pdf",
        lifecycle: "active",
      })
    : null;

  const opamp = opAmps
    ? await createComponent(db, {
        categoryId: String(opAmps.id),
        manufacturer: "Microchip",
        manufacturerPartNumber: "MCP6024-I/P",
        name: "MCP6024 Quad rail-to-rail op-amp",
        description: exampleNote,
        datasheetUrl: "https://ww1.microchip.com/downloads/aemDocuments/documents/APID/ProductDocuments/DataSheets/22237C.pdf",
        lifecycle: "active",
      })
    : null;

  // ── save attributes for example components ────────────────────────────────
  if (resistor) {
    const attrs: { definitionId: number; value: string }[] = [];
    const addAttr = (code: string, value: string) => {
      const def = defByCode.get(code);
      if (def) attrs.push({ definitionId: def.id, value });
    };
    addAttr("resistance",   "10000");
    addAttr("res_power",    "0.125");
    addAttr("res_tolerance","1");
    addAttr("res_tcr",      "100");
    addAttr("res_type",     "Thick film");
    addAttr("package",      "0805");
    addAttr("temp_min",     "-55");
    addAttr("temp_max",     "155");
    if (attrs.length) await saveComponentAttributes(db, resistor.id, resistor.version, attrs);
  }

  if (capacitor) {
    const attrs: { definitionId: number; value: string }[] = [];
    const addAttr = (code: string, value: string) => {
      const def = defByCode.get(code);
      if (def) attrs.push({ definitionId: def.id, value });
    };
    addAttr("cap_capacitance", "10");
    addAttr("cap_voltage",     "16");
    addAttr("cap_tolerance",   "10");
    addAttr("cap_dielectric",  "X5R");
    addAttr("package",         "0805");
    addAttr("temp_min",        "-55");
    addAttr("temp_max",        "85");
    if (attrs.length) await saveComponentAttributes(db, capacitor.id, capacitor.version, attrs);
  }

  if (mcu) {
    const attrs: { definitionId: number; value: string }[] = [];
    const addAttr = (code: string, value: string) => {
      const def = defByCode.get(code);
      if (def) attrs.push({ definitionId: def.id, value });
    };
    addAttr("mcu_arch",     "AVR (8-bit)");
    addAttr("mcu_cores",    "1");
    addAttr("mcu_freq",     "20");
    addAttr("mcu_flash",    "32");
    addAttr("mcu_ram",      "2");
    addAttr("mcu_eeprom",   "1024");
    addAttr("mcu_vcc_min",  "1.8");
    addAttr("mcu_vcc_max",  "5.5");
    addAttr("mcu_gpio",     "23");
    addAttr("mcu_adc_res",  "10");
    addAttr("mcu_adc_ch",   "8");
    addAttr("mcu_uart",     "1");
    addAttr("mcu_spi",      "1");
    addAttr("mcu_i2c",      "1");
    addAttr("mcu_timers",   "15");
    addAttr("package",      "TQFP-32");
    addAttr("temp_min",     "-40");
    addAttr("temp_max",     "85");
    if (attrs.length) await saveComponentAttributes(db, mcu.id, mcu.version, attrs);
  }

  if (mosfet) {
    const attrs: { definitionId: number; value: string }[] = [];
    const addAttr = (code: string, value: string) => {
      const def = defByCode.get(code);
      if (def) attrs.push({ definitionId: def.id, value });
    };
    addAttr("nmos_vds",           "55");
    addAttr("nmos_vgs",           "20");
    addAttr("nmos_vgsth",         "1.5");
    addAttr("nmos_rdson",         "22");   // 22 mΩ @ Vgs=10V
    addAttr("nmos_rdson_vgs",     "10");
    addAttr("nmos_id",            "47");
    addAttr("nmos_idpeak",        "160");
    addAttr("nmos_pd",            "107");
    addAttr("nmos_qg",            "48");
    addAttr("nmos_qgs",           "11");
    addAttr("nmos_qgd",           "24");
    addAttr("nmos_ciss",          "2530");
    addAttr("nmos_coss",          "457");
    addAttr("nmos_crss",          "305");
    addAttr("nmos_rthja",         "60");
    addAttr("nmos_rthjc",         "1.17");
    addAttr("nmos_body_diode_vf", "1.0");
    addAttr("package",            "TO-220AB");
    addAttr("temp_min",           "-55");
    addAttr("temp_max",           "175");
    if (attrs.length) await saveComponentAttributes(db, mosfet.id, mosfet.version, attrs);
  }

  if (opamp) {
    const attrs: { definitionId: number; value: string }[] = [];
    const addAttr = (code: string, value: string) => {
      const def = defByCode.get(code);
      if (def) attrs.push({ definitionId: def.id, value });
    };
    addAttr("opa_gbp",      "10");
    addAttr("opa_vos",      "250");
    addAttr("opa_ib",       "1000");
    addAttr("opa_sr",       "7");
    addAttr("opa_vcc_min",  "2.5");
    addAttr("opa_vcc_max",  "5.5");
    addAttr("opa_icc",      "375");
    addAttr("opa_vn",       "8.7");
    addAttr("opa_cmrr",     "80");
    addAttr("opa_rrin",     "true");
    addAttr("opa_rrout",    "true");
    addAttr("opa_channels", "4");
    addAttr("package",      "PDIP-14");
    addAttr("temp_min",     "-40");
    addAttr("temp_max",     "125");
    if (attrs.length) await saveComponentAttributes(db, opamp.id, opamp.version, attrs);
  }

  // ── inventory ─────────────────────────────────────────────────────────────
  const cabinet = await createLocation(db, { name: "Lab cabinet", description: exampleNote, parentId: "" });
  const drawer = await createLocation(db, {
    name: "Drawer A",
    description: exampleNote,
    parentId: cabinet ? String(cabinet.id) : "",
  });

  if (resistor && drawer) {
    await applyStockMovement(db, {
      kind: "receive",
      componentId: String(resistor.id),
      toLocationId: String(drawer.id),
      quantity: "25",
      note: exampleNote,
    });
  }
  if (capacitor && drawer) {
    await applyStockMovement(db, {
      kind: "receive",
      componentId: String(capacitor.id),
      toLocationId: String(drawer.id),
      quantity: "10",
      note: exampleNote,
    });
  }
  if (mosfet && drawer) {
    await applyStockMovement(db, {
      kind: "receive",
      componentId: String(mosfet.id),
      toLocationId: String(drawer.id),
      quantity: "5",
      note: exampleNote,
    });
  }

  const lots = await listStock(db);
  for (const lot of lots) {
    const minimum = lot.manufacturerPartNumber === "RC0805FR-0710KL" ? "10" : "2";
    await setMinimumQuantity(db, lot.id, lot.version, minimum);
  }

  // ── battery ───────────────────────────────────────────────────────────────
  const nmcModel = await saveBatteryModel(db, null, {
    manufacturer: "Samsung SDI",
    model: "INR18650-35E",
    chemistry: "NMC",
    formFactor: "18650",
    nominalVoltageV: "3.6",
    nominalCapacityMah: "3500",
    maxChargeVoltageV: "4.2",
    cutoffVoltageV: "2.65",
    maxChargeCurrentA: "2.0",
    maxDischargeCurrentA: "8.0",
    notes: exampleNote,
    lifecycle: "active",
  });
  const lfpModel = await saveBatteryModel(db, null, {
    manufacturer: "A123 Systems",
    model: "ANR26650M1B",
    chemistry: "LiFePO4",
    formFactor: "26650",
    nominalVoltageV: "3.3",
    nominalCapacityMah: "2500",
    maxChargeVoltageV: "3.6",
    cutoffVoltageV: "2.0",
    maxChargeCurrentA: "10.0",
    maxDischargeCurrentA: "50.0",
    notes: exampleNote,
    lifecycle: "active",
  });

  if (nmcModel && drawer) {
    const cell1 = await saveBattery(db, null, {
      batteryModelId: String(nmcModel.id),
      locationId: String(drawer.id),
      code: "EXAMPLE-35E-01",
      status: "in_service",
      acquiredOn: "2026-01-15",
      source: "NKON",
      packGroup: "BenchPack-3S1P",
      notes: exampleNote,
    });
    if (cell1) {
      const cap1 = await recordBatteryTest(db, {
        batteryId: String(cell1.id),
        testedAt: "2026-01-20T10:00:00.000Z",
        kind: "capacity",
        capacityMah: "3440",
        energyWh: "12.35",
        dischargeCurrentA: "1.0",
        startingVoltageV: "4.20",
        cutoffVoltageV: "2.65",
        durationMinutes: "206",
        temperatureC: "24",
        equipment: "DL24 Electronic Load",
        method: "CC discharge",
        conditions: "1.0A CC, 4.20V to 2.65V",
        notes: "Initial baseline capacity",
      });
      await recordBatteryTest(db, {
        batteryId: String(cell1.id),
        testedAt: "2026-01-21T09:00:00.000Z",
        kind: "internal_resistance",
        internalResistanceMohm: "34.2",
        voltageV: "3.81",
        temperatureC: "23",
        equipment: "YR1035+",
        method: "4-wire AC 1kHz",
        conditions: "Rested 12h",
        notes: exampleNote,
      });
      await recordBatteryTest(db, {
        batteryId: String(cell1.id),
        testedAt: "2026-02-01T10:30:00.000Z",
        kind: "voltage",
        voltageV: "3.72",
        temperatureC: "22",
        equipment: "Fluke 87V",
        method: "OCV",
        notes: exampleNote,
      });
      await recordBatteryTest(db, {
        batteryId: String(cell1.id),
        testedAt: "2026-03-10T14:00:00.000Z",
        kind: "capacity",
        capacityMah: "3310",
        energyWh: "11.88",
        dischargeCurrentA: "1.0",
        startingVoltageV: "4.20",
        cutoffVoltageV: "2.65",
        durationMinutes: "198",
        temperatureC: "24",
        equipment: "DL24 Electronic Load",
        method: "CC discharge",
        conditions: "1.0A CC, 4.20V to 2.65V",
        notes: "Follow-up after 20 cycles",
      });
      await recordBatteryTest(db, {
        batteryId: String(cell1.id),
        testedAt: "2026-03-11T09:00:00.000Z",
        kind: "internal_resistance",
        internalResistanceMohm: "36.8",
        voltageV: "3.79",
        temperatureC: "23",
        equipment: "YR1035+",
        method: "4-wire AC 1kHz",
        conditions: "Rested 12h",
        notes: exampleNote,
      });
      if (cap1) await setBaselineTest(db, cell1.id, cap1.id);
    }

    const cell2 = await saveBattery(db, null, {
      batteryModelId: String(nmcModel.id),
      locationId: String(drawer.id),
      code: "EXAMPLE-35E-02",
      status: "stored",
      acquiredOn: "2026-01-15",
      source: "NKON",
      packGroup: "BenchPack-3S1P",
      notes: exampleNote,
    });
    if (cell2) {
      await recordBatteryTest(db, {
        batteryId: String(cell2.id),
        testedAt: "2026-01-20T14:00:00.000Z",
        kind: "capacity",
        capacityMah: "3410",
        energyWh: "12.22",
        dischargeCurrentA: "1.0",
        startingVoltageV: "4.20",
        cutoffVoltageV: "2.65",
        durationMinutes: "204",
        temperatureC: "24",
        equipment: "DL24 Electronic Load",
        method: "CC discharge",
        conditions: "1.0A CC, 4.20V to 2.65V",
        notes: "Initial test",
      });
      await recordBatteryTest(db, {
        batteryId: String(cell2.id),
        testedAt: "2026-01-21T09:15:00.000Z",
        kind: "internal_resistance",
        internalResistanceMohm: "35.5",
        voltageV: "3.80",
        temperatureC: "23",
        equipment: "YR1035+",
        method: "4-wire AC 1kHz",
        notes: exampleNote,
      });
    }
  }

  if (lfpModel && drawer) {
    const cell3 = await saveBattery(db, null, {
      batteryModelId: String(lfpModel.id),
      locationId: String(drawer.id),
      code: "EXAMPLE-LFP-01",
      status: "stored",
      acquiredOn: "2026-02-01",
      source: "Salvaged pack",
      notes: exampleNote,
    });
    if (cell3) {
      await recordBatteryTest(db, {
        batteryId: String(cell3.id),
        testedAt: "2026-02-05T11:00:00.000Z",
        kind: "capacity",
        capacityMah: "2380",
        energyWh: "7.62",
        dischargeCurrentA: "2.0",
        startingVoltageV: "3.60",
        cutoffVoltageV: "2.00",
        durationMinutes: "71",
        temperatureC: "22",
        equipment: "DL24 Electronic Load",
        method: "CC discharge",
        conditions: "2.0A CC, 3.60V to 2.00V",
        notes: "Baseline test",
      });
      await recordBatteryTest(db, {
        batteryId: String(cell3.id),
        testedAt: "2026-02-06T09:00:00.000Z",
        kind: "internal_resistance",
        internalResistanceMohm: "10.4",
        voltageV: "3.31",
        temperatureC: "22",
        equipment: "YR1035+",
        method: "4-wire AC 1kHz",
        notes: exampleNote,
      });
    }
  }

  const nimhModel = await saveBatteryModel(db, null, {
    manufacturer: "Panasonic",
    model: "BK-3HCCE",
    chemistry: "NiMH",
    formFactor: "AA",
    nominalVoltageV: "1.2",
    nominalCapacityMah: "2500",
    maxChargeVoltageV: "1.5",
    cutoffVoltageV: "1.0",
    maxChargeCurrentA: "2.5",
    maxDischargeCurrentA: "5",
    notes: exampleNote,
    lifecycle: "active",
  });
  if (nimhModel && drawer) {
    const nimh = await saveBattery(db, null, {
      batteryModelId: String(nimhModel.id),
      locationId: String(drawer.id),
      code: "EXAMPLE-NIMH-01",
      status: "in_service",
      acquiredOn: "2024-09-01",
      source: "Local shop",
      notes: "Example NiMH AA. Its voltage is not comparable with the lithium cells.",
    });
    if (nimh) {
      await recordBatteryTest(db, {
        batteryId: String(nimh.id),
        testedAt: "2026-04-02T10:00:00.000Z",
        kind: "capacity",
        capacityMah: "2460",
        energyWh: "2.95",
        dischargeCurrentA: "0.5",
        startingVoltageV: "1.42",
        cutoffVoltageV: "1.00",
        durationMinutes: "295",
        temperatureC: "21",
        equipment: "ZKETECH EBC-A20",
        method: "Constant current",
        conditions: "0.2C to 1.00 V",
        notes: "Incoming check.",
      });
    }
  }

  // ── project + BOM ─────────────────────────────────────────────────────────
  const project = await saveProject(db, null, {
    name: "Example bench supply",
    summary: exampleNote,
    status: "planning",
  });
  if (project && resistor) {
    await saveBomLine(db, null, {
      projectId: String(project.id),
      componentId: String(resistor.id),
      quantityRequired: "2",
      referenceDesignators: "R1, R2",
      notes: "",
    });
  }
  if (project && capacitor) {
    await saveBomLine(db, null, {
      projectId: String(project.id),
      componentId: String(capacitor.id),
      quantityRequired: "1",
      referenceDesignators: "C1",
      notes: "",
    });
  }
  if (project && mosfet) {
    await saveBomLine(db, null, {
      projectId: String(project.id),
      componentId: String(mosfet.id),
      quantityRequired: "2",
      referenceDesignators: "Q1, Q2",
      notes: "",
    });
  }
}

export async function ensureExampleBatteries(db: AppDatabase) {
  const existing = await db.select({ code: batteries.code }).from(batteries);
  if (existing.some((cell) => !cell.code.startsWith("EXAMPLE"))) return;
  if (existing.length === 0) return;
  if (existing.some((cell) => cell.code === "EXAMPLE-35E-01")) return;

  const [location] = await db.select().from(storageLocations).where(eq(storageLocations.name, "Drawer A"));
  const locationId = location ? String(location.id) : "";
  const nmcModel = await saveBatteryModel(db, null, {
    manufacturer: "Samsung SDI",
    model: "INR18650-35E",
    chemistry: "NMC",
    formFactor: "18650",
    nominalVoltageV: "3.6",
    nominalCapacityMah: "3500",
    maxChargeVoltageV: "4.2",
    cutoffVoltageV: "2.65",
    maxChargeCurrentA: "2",
    maxDischargeCurrentA: "8",
    notes: exampleNote,
    lifecycle: "active",
  });
  const lfpModel = await saveBatteryModel(db, null, {
    manufacturer: "A123 Systems",
    model: "ANR26650M1B",
    chemistry: "LiFePO4",
    formFactor: "26650",
    nominalVoltageV: "3.3",
    nominalCapacityMah: "2500",
    maxChargeVoltageV: "3.6",
    cutoffVoltageV: "2.0",
    maxChargeCurrentA: "10",
    maxDischargeCurrentA: "50",
    notes: exampleNote,
    lifecycle: "active",
  });
  const nimhModel = await saveBatteryModel(db, null, {
    manufacturer: "Panasonic",
    model: "BK-3HCCE",
    chemistry: "NiMH",
    formFactor: "AA",
    nominalVoltageV: "1.2",
    nominalCapacityMah: "2500",
    maxChargeVoltageV: "1.5",
    cutoffVoltageV: "1.0",
    maxChargeCurrentA: "2.5",
    maxDischargeCurrentA: "5",
    notes: exampleNote,
    lifecycle: "active",
  });
  if (!nmcModel || !lfpModel || !nimhModel) return;

  const cell1 = await saveBattery(db, null, {
    batteryModelId: String(nmcModel.id),
    locationId,
    code: "EXAMPLE-35E-01",
    status: "in_service",
    acquiredOn: "2025-11-02",
    source: "NKON",
    newPackName: "Bench pack 3S1P",
    notes: "Example cell. First of three matched Samsung INR18650-35E cells.",
  });
  if (cell1) {
    const baseline = await recordBatteryTest(db, {
      batteryId: String(cell1.id),
      testedAt: "2025-11-08T09:15:00.000Z",
      kind: "capacity",
      capacityMah: "3428",
      energyWh: "12.41",
      dischargeCurrentA: "0.68",
      startingVoltageV: "4.18",
      cutoffVoltageV: "2.65",
      durationMinutes: "302",
      temperatureC: "23.4",
      equipment: "ZKETECH EBC-A20",
      method: "Constant current",
      conditions: "0.2C to 2.65 V after a 4.20 V CC-CV charge",
      attachmentCsv: "minute,voltage_v,current_a\n0,4.18,0.68\n150,3.62,0.68\n302,2.65,0.68",
      notes: "Incoming capacity check.",
    });
    await recordBatteryTest(db, {
      batteryId: String(cell1.id),
      testedAt: "2026-06-14T16:40:00.000Z",
      kind: "capacity",
      capacityMah: "3296",
      energyWh: "11.87",
      dischargeCurrentA: "0.68",
      startingVoltageV: "4.17",
      cutoffVoltageV: "2.65",
      durationMinutes: "291",
      temperatureC: "24.1",
      equipment: "ZKETECH EBC-A20",
      method: "Constant current",
      conditions: "0.2C to 2.65 V after a 4.20 V CC-CV charge",
      notes: "Same conditions as the baseline, about 80 cycles later.",
    });
    await recordBatteryTest(db, {
      batteryId: String(cell1.id),
      testedAt: "2026-06-15T08:05:00.000Z",
      kind: "capacity",
      capacityMah: "3010",
      energyWh: "10.22",
      dischargeCurrentA: "3.4",
      startingVoltageV: "4.18",
      cutoffVoltageV: "2.80",
      durationMinutes: "53",
      temperatureC: "27.6",
      equipment: "ZKETECH EBC-A20",
      method: "Constant current",
      conditions: "1C to 2.80 V. Not comparable with the 0.2C baseline.",
      notes: "High-rate check.",
    });
    await recordBatteryTest(db, {
      batteryId: String(cell1.id),
      testedAt: "2026-06-15T08:20:00.000Z",
      kind: "internal_resistance",
      internalResistanceMohm: "22.4",
      voltageV: "3.92",
      temperatureC: "24.0",
      equipment: "YR1035+",
      method: "1 kHz AC, 4-wire",
      conditions: "Rested 2 hours at about 40% state of charge",
      notes: "",
    });
    await recordBatteryTest(db, {
      batteryId: String(cell1.id),
      testedAt: "2026-11-20T18:10:00.000Z",
      kind: "voltage",
      voltageV: "3.71",
      temperatureC: "21.5",
      equipment: "Fluke 87V",
      method: "Open-circuit, 30 minute rest",
      conditions: "Stored at room temperature",
      notes: "",
    });
    if (baseline) await setBaselineTest(db, cell1.id, baseline.id);
  }

  const cell2 = await saveBattery(db, null, {
    batteryModelId: String(nmcModel.id),
    locationId,
    code: "EXAMPLE-35E-02",
    status: "stored",
    acquiredOn: "2025-11-02",
    source: "NKON",
    newPackName: "Bench pack 3S1P",
    notes: "Example cell. Slightly higher resistance than 35E-01.",
  });
  if (cell2) {
    await recordBatteryTest(db, {
      batteryId: String(cell2.id),
      testedAt: "2025-11-08T11:00:00.000Z",
      kind: "capacity",
      capacityMah: "3384",
      energyWh: "12.18",
      dischargeCurrentA: "0.68",
      startingVoltageV: "4.17",
      cutoffVoltageV: "2.65",
      durationMinutes: "298",
      temperatureC: "23.6",
      equipment: "ZKETECH EBC-A20",
      method: "Constant current",
      conditions: "0.2C to 2.65 V after a 4.20 V CC-CV charge",
      notes: "Incoming capacity check.",
    });
    await recordBatteryTest(db, {
      batteryId: String(cell2.id),
      testedAt: "2025-11-08T12:10:00.000Z",
      kind: "internal_resistance",
      internalResistanceMohm: "27.8",
      voltageV: "3.88",
      temperatureC: "23.6",
      equipment: "YR1035+",
      method: "1 kHz AC, 4-wire",
      conditions: "Rested 2 hours",
      notes: "",
    });
  }

  const cell3 = await saveBattery(db, null, {
    batteryModelId: String(lfpModel.id),
    locationId,
    code: "EXAMPLE-LFP-01",
    status: "stored",
    acquiredOn: "2026-03-19",
    source: "Salvaged e-bike pack",
    notes: "Example LiFePO4 cell. Do not compare its voltage with the NMC cells.",
  });
  if (cell3) {
    await recordBatteryTest(db, {
      batteryId: String(cell3.id),
      testedAt: "2026-03-21T13:30:00.000Z",
      kind: "capacity",
      capacityMah: "2410",
      energyWh: "7.71",
      dischargeCurrentA: "1.25",
      startingVoltageV: "3.45",
      cutoffVoltageV: "2.50",
      durationMinutes: "116",
      temperatureC: "22.0",
      equipment: "ZKETECH EBC-A20",
      method: "Constant current",
      conditions: "0.5C to 2.50 V after a 3.60 V charge",
      notes: "Incoming check after removal from the pack.",
    });
    await recordBatteryTest(db, {
      batteryId: String(cell3.id),
      testedAt: "2026-03-21T14:00:00.000Z",
      kind: "internal_resistance",
      internalResistanceMohm: "11.6",
      voltageV: "3.28",
      temperatureC: "22.2",
      equipment: "YR1035+",
      method: "1 kHz AC, 4-wire",
      notes: "",
    });
  }

  await saveBattery(db, null, {
    batteryModelId: String(nimhModel.id),
    locationId,
    code: "EXAMPLE-NIMH-01",
    status: "in_service",
    acquiredOn: "2024-09-01",
    source: "Local shop",
    notes: "Example NiMH AA. Voltage and capacity are not comparable with the lithium cells.",
  });
}
