import { eq, sql } from "drizzle-orm";
import type { AppDatabase } from "@/db/client";
import { componentCategories, attributeDefinitions } from "@/db/schema";
import { createComponent, saveComponentAttributes } from "@/server/catalog";
import { applyStockMovement, createLocation, setMinimumQuantity, listStock } from "@/server/inventory";
import { recordBatteryTest, saveBattery, saveBatteryModel } from "@/server/batteries";
import { saveBomLine, saveProject } from "@/server/projects";

const exampleNote = "Example record included so the lab is not empty on first launch.";

export async function seedIfEmpty(db: AppDatabase) {
  const result = await db.execute(sql`select count(*)::int as count from components`);
  const rows = Array.isArray(result) ? result : result.rows;
  if (Number(rows[0]?.count ?? 0) > 0) return;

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
  const model = await saveBatteryModel(db, null, {
    manufacturer: "Samsung SDI",
    model: "INR18650-35E",
    chemistry: "NMC",
    formFactor: "18650",
    nominalVoltageV: "3.6",
    nominalCapacityMah: "3500",
    notes: exampleNote,
    lifecycle: "active",
  });
  if (model && drawer) {
    const cell = await saveBattery(db, null, {
      batteryModelId: String(model.id),
      locationId: String(drawer.id),
      code: "EXAMPLE-CELL-01",
      status: "stored",
      acquiredOn: "2026-01-15",
      notes: exampleNote,
    });
    if (cell) {
      await recordBatteryTest(db, {
        batteryId: String(cell.id),
        testedAt: "2026-02-01T10:30:00.000Z",
        kind: "voltage",
        voltageV: "3.72",
        internalResistanceMohm: "",
        capacityMah: "",
        customLabel: "",
        customValue: "",
        customUnit: "",
        notes: exampleNote,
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
