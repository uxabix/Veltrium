export function mapAuthenticity(source: string, originality: string, current?: string | null): string | null {
  const o = originality.trim().toLowerCase();
  if (o === "fake") return "Confirmed fake";
  if (o === "original") return "Original";
  if (/fake/i.test(source)) return "Confirmed fake";
  if (/original/i.test(source) && !/likely|supposedly/i.test(source)) return "Original";
  if (/likely original|supposedly original/i.test(source)) return "Suspect / unknown";
  if (/aliexpress/i.test(source) && !o) return current === "Original" ? current : "Suspect / unknown";
  return null;
}

export function mapSource(refSource: string, current?: string | null): string | null {
  const s = refSource.trim();
  if (!s) return null;
  if (current && current.trim() === s) return null;
  return s;
}

export function inferManufacturer(mpn: string, category: string | null, refSource: string): string | null {
  const m = mpn.trim();
  if (/^ir[flpz]/i.test(m)) return "Infineon";
  if (/^ao340/i.test(m)) return "Alpha & Omega";
  if (/^mcp|^attiny|^avr|^dac8830/i.test(m)) return "Microchip";
  if (/^tlc|^tl43|^lm3|^ne55|^ua74|^tl49|^dac/i.test(m)) return "Texas Instruments";
  if (/^ams1117/i.test(m)) return "Advanced Monolithic";
  if (/^ch32/i.test(m)) return "WCH";
  if (/^stm32/i.test(m)) return "STMicroelectronics";
  if (/^esp32/i.test(m)) return "Espressif";
  if (/^rp2040/i.test(m)) return "Raspberry Pi";
  if (/original,\s*microchip/i.test(refSource)) return "Microchip";
  if (/texas instruments|ti\b/i.test(refSource)) return "Texas Instruments";
  if (category?.includes("MOSFET") && /^ir/i.test(m)) return "Infineon";
  return null;
}