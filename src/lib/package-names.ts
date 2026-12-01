/** Canonical package attribute values and alias folding (DIP-8 → PDIP-8, etc.). */

const CANONICAL_ALIASES: Record<string, string> = {
  dip: "PDIP-8",
  "dip-8": "PDIP-8",
  "dip-14": "PDIP-14",
  "dip-16": "PDIP-16",
  "dip-18": "PDIP-18",
  pdip: "PDIP-8",
  "pdip-8": "PDIP-8",
  "through-hole": "DO-41",
  "through hole": "DO-41",
  "through hole diode": "DO-41",
  "dev board": "development board",
  "to-220f-3": "TO-220F",
};

export function canonicalPackageName(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return trimmed;
  const alias = CANONICAL_ALIASES[trimmed.toLowerCase()];
  return alias ?? trimmed;
}

export function packageFromMpnBracket(mpn: string): string | null {
  const m = mpn.match(/\[(.+?)\]/);
  return m ? m[1].trim() : null;
}

/** Normalize package names from the reference CSV to catalog package attribute values. */
export function normalizePackage(
  raw: string,
  mpn: string,
  category: string | null,
  currentPackage?: string | null,
): string | null {
  const pkg = raw.trim() || (currentPackage ?? "").trim();
  if (!pkg) return null;
  const lower = pkg.toLowerCase();

  const map: Record<string, string> = {
    dip: "PDIP-8",
    soic: "SOIC-8",
    "soic-28 narrow package (surface-mount).": "SOIC-28",
    "pdip-28 (through-hole dip package)": "PDIP-28",
    "pdip-8": "PDIP-8",
    "dip-8": "PDIP-8",
    pdip: "PDIP-8",
    "through hole diode": "DO-41",
    "through-hole": "DO-41",
    "through hole": "DO-41",
    std: "DO-203-AB (STD-202)",
    "std-202": "DO-203-AB (STD-202)",
    "sot-32": "SOT-32",
    "dev board": "development board",
    module: "module",
    "tssop-20": "TSSOP-20",
    "sop-8": "SOP-8",
    "msop-8": "MSOP-8",
    "qfn-20": "QFN-20",
    "to-252 ": "TO-252",
    "to-247": "TO-247",
    "to-220": "TO-220",
    "to-220f-3": "TO-220F",
    "to-126": "TO-126",
    "to-92": "TO-92",
    "sot-23": "SOT-23",
    "sot-89": "SOT-89",
    "sot-223": "SOT-223",
    "sod-123": "SOD-123",
    "sod-323": "SOD-323",
    "ll-34": "LL-34",
    "sip 3l": "SIP-3",
    "10a10": "DO-203-AB (STD-202)",
    "13003": "SOT-32",
  };

  if (map[lower]) return map[lower];

  const bracketTail = mpn.match(/\[(.+?)\]/);
  if (bracketTail) {
    const inner = bracketTail[1]!.trim().toLowerCase();
    if (map[inner]) return map[inner]!;
    return canonicalPackageName(bracketTail[1]!.trim());
  }

  const knownPins: Record<string, string> = {
    NE555P: "PDIP-8",
    NE5532P: "PDIP-8",
    LM358P: "PDIP-8",
    LM324N: "PDIP-14",
    LM339N: "PDIP-14",
    UA741CN: "PDIP-8",
    LM393: "PDIP-8",
    LM386: "PDIP-8",
    "74HC595N": "PDIP-16",
    CD4017BE: "PDIP-16",
    CD4028BE: "PDIP-16",
    ULN2003AN: "PDIP-16",
    ULN2803APG: "PDIP-18",
    TL494CH: "PDIP-16",
    LM3914: "PDIP-18",
    PC817: "DIP-4",
    "MCP6024-I/P": "PDIP-14",
    "MCP6V07-E/SN": "SOIC-8",
    "AVR128DA28-I/SO": "SOIC-28",
    "AVR128DA28-I/SP": "PDIP-28",
    "10A10": "DO-203-AB (STD-202)",
  };
  const coreMpn = mpn.replace(/\s*\[.*?\]\s*/g, " ").trim();
  const key = coreMpn.trim().toUpperCase();
  if (knownPins[key]) return knownPins[key];
  if (/^13003/i.test(coreMpn)) return "SOT-32";

  if (/^pdip|^dip|^soic|^to-|^sot|^qfn|^tssop|^msop|^plcc/i.test(pkg)) {
    return canonicalPackageName(pkg.replace(/\s+/g, " ").trim());
  }

  if (lower === "dip" && category === "Logic ICs") return "PDIP-16";

  return canonicalPackageName(pkg);
}

/** Pairs of legacy names that must collapse to one profile in the package library. */
export const PACKAGE_PROFILE_MERGE: [string, string][] = [
  ["DIP-8", "PDIP-8"],
  ["DIP-14", "PDIP-14"],
  ["DIP-16", "PDIP-16"],
  ["DIP-18", "PDIP-18"],
  ["through-hole", "DO-41"],
];