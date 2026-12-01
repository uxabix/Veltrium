const STRIP_PATTERNS = [
  /\bVCE up to[^.]*\./gi,
  /\bVDS[^.]*\./gi,
  /\bIC[~ ]+[^.]*\./gi,
  /\bSupply voltage[^.]*\./gi,
  /\bRDS\(on\)[^.]*\./gi,
  /\bOutput range[^.]*\./gi,
  /\bKey specs:[\s\S]*?(?=Applications:|$)/gi,
  /\bType:[^\n]+\n/gi,
];

export function parseBrokenDescription(text: string): { packageHint?: string; body: string } {
  if (!/^Package:/i.test(text)) return { body: text };
  const pkgMatch = text.match(/^Package:\s*([^D]+?)(?:Description:|$)/i);
  const pkg = pkgMatch?.[1]?.trim();
  const bodyMatch = text.match(/Description:\s*([\s\S]+)/i);
  const body = bodyMatch?.[1]?.trim() ?? text.replace(/^Package:[^\n]+\n?/i, "").trim();
  return { packageHint: pkg, body };
}

function stripSpecDuplication(body: string): string {
  let out = body;
  for (const p of STRIP_PATTERNS) out = out.replace(p, " ");
  return out.replace(/\s{2,}/g, " ").trim();
}

function practicalClosing(category: string | null, mpn: string): string {
  const t = `${category} ${mpn}`.toLowerCase();
  if (category?.startsWith("BJTs")) {
    return "In the lab, keep a handful for breadboard switching and discrete logic level shifting; MOSFETs are usually a better choice when you need efficient power switching.";
  }
  if (category?.includes("MOSFET")) {
    return "Pick logic-level parts when the gate is driven from 3.3 V or 5 V MCU pins; verify avalanche and SOA if you switch inductive loads without a snubber.";
  }
  if (category === "Displays" && /module|screen|tft|oled/i.test(t)) {
    return "Most of these boards are wiring adapters around a controller IC—check logic voltage (often 3.3 V), SPI/I²C pinout, and backlight current before soldering.";
  }
  if (category === "Microcontrollers" && /dev board|esp|arduino|stm32|pico/i.test(t)) {
    return "Use as a firmware sandbox: flash with the vendor tool-chain, map USB-UART wiring once, then harvest the MCU or keep the board for quick bring-up.";
  }
  if (category === "Rectifier diodes" || category === "Schottky diodes") {
    return "Match reverse voltage to your rail with margin; Schottky drops less forward voltage but leaks more at high temperature.";
  }
  if (category === "Voltage regulators (linear)") {
    return "Expect heat proportional to (Vin − Vout) × Iout—attach a heatsink or switch to a buck converter when efficiency matters.";
  }
  if (category === "Op-amps") {
    return "Decouple supplies locally, stay inside input common-mode range, and do not assume rail-to-rail swing unless the datasheet says so.";
  }
  if (category === "Sensors" && /module/i.test(t)) {
    return "Modules ship with pull-ups and regulators on-board; measure idle current and I/O levels before tying them to a 5 V-tolerant MCU.";
  }
  return "";
}

export function buildDescription(
  current: string,
  refDescription: string,
  category: string | null,
  mpn: string,
): string {
  if (!current.trim() && !refDescription.trim()) return "";

  const mustRewrite =
    /^Package:/i.test(current) ||
    current.trim().length < 45 ||
    /^[\w ]+$/i.test(current.trim()) && current.trim().length < 80;

  if (!mustRewrite && current.trim().length > 80 && !/^Package:/i.test(current)) {
    return current.trim();
  }

  let base = current.trim() || refDescription.trim();
  const broken = parseBrokenDescription(base);
  if (broken.body) base = broken.body;
  else if (refDescription.trim()) base = refDescription.trim();

  base = stripSpecDuplication(base);
  base = base.replace(/\s+([,.;:])/g, "$1").trim();

  if (base.length < 60 && refDescription.length > base.length) {
    base = stripSpecDuplication(refDescription);
  }

  if (base.length > 1200) {
    const cut = base.slice(0, 1150);
    const lastDot = cut.lastIndexOf(".");
    base = (lastDot > 400 ? cut.slice(0, lastDot + 1) : cut) + " …";
  }

  return base;
}