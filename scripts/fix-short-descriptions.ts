import { eq, inArray } from "drizzle-orm";
import { createDatabase } from "../src/db/client";
import { components } from "../src/db/schema";
import { updateComponent } from "../src/server/catalog";

const FIXES: Record<string, string> = {
  "1 Digit segment Red LED display with 1 dot":
    "Single-digit common-cathode 7-segment LED module for bench readouts and front panels. Treat as a bare display element: you still need current-limiting resistors per segment and a driver (MCU, 74HC595, or similar); brightness depends on duty cycle in multiplexed layouts.",
  "4 Digits segment Red LED display with 4 dots":
    "Four-digit multiplexed 7-segment LED block, typically common-cathode or common-anode. Plan for per-segment resistors and a refresh rate high enough to avoid visible flicker when scanning digits from a microcontroller.",
  "Red LED Matrix 8x8":
    "8×8 red LED dot matrix for scroll text, icons, or simple game graphics. Requires constant multiplexing and a fairly stiff row/column drive; pair with a dedicated LED driver (MAX7219-class) if you do not want to spend MCU cycles bit-banging dozens of pins.",
  "Oled Screen SSH1106 1.3 inch 128x64 I2C":
    "1.3″ 128×64 monochrome OLED module using the SSH1106/SSD1306 family controller over I²C. Same programming model as ubiquitous 0.96″ SSD1306 boards, but the larger panel needs more RAM for a full framebuffer and often runs at 3.3 V logic.",
  IRPF460:
    "Marked as counterfeit in stock: measured breakdown is far below the 500 V label, so treat as a ~100 V part only. Even genuine IRPF460 devices are for high-voltage, moderate-current offline switching—not for low-voltage logic-driven loads; use newer logic-level FETs when an MCU drives the gate.",
  "KT605BM (КТ605БМ, date code 86)":
    "Soviet-era high-voltage NPN switch salvaged from old equipment (date code 1986). Suitable for nostalgia repairs and flyback/line-output experiments, but verify VCEO and gain before trusting it in a new design—modern MJE13007/MJE13009 types are easier to source.",
};

async function main() {
  const db = await createDatabase();
  const mpns = Object.keys(FIXES);
  const rows = await db.select().from(components).where(inArray(components.manufacturerPartNumber, mpns));
  for (const row of rows) {
    const text = FIXES[row.manufacturerPartNumber];
    if (!text) continue;
    await updateComponent(db, row.id, {
      categoryId: row.categoryId != null ? String(row.categoryId) : "",
      manufacturer: row.manufacturer,
      manufacturerPartNumber: row.manufacturerPartNumber,
      name: row.name,
      description: text,
      datasheetUrl: row.datasheetUrl ?? "",
      imageUrl: row.imageUrl ?? "",
      notes: row.notes,
      supplierName: row.supplierName,
      supplierUrl: row.supplierUrl ?? "",
      supplierPartNumber: row.supplierPartNumber,
      lifecycle: row.lifecycle as "active" | "archived",
      version: row.version,
    });
    console.log("fixed", row.manufacturerPartNumber);
  }
}

main();