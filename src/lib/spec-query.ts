export type QuantityKind = "voltage" | "current" | "resistance" | "capacitance" | "power";
export type CompareMode = "atLeast" | "atMost" | "about" | "auto";

export type ParsedQuantity = {
  kind: QuantityKind;
  si: number;
  mode: CompareMode;
  label: string;
};

export type SpecQuery = {
  categories: string[];
  quantities: ParsedQuantity[];
  supply: boolean;
  stockOnly: boolean;
};

const CATEGORIES: { pattern: RegExp; name: string }[] = [
  { pattern: /n-?channel|nmos|n-mos|n-канальн/, name: "MOSFETs (N-channel)" },
  { pattern: /p-?channel|pmos|p-mos|p-канальн/, name: "MOSFETs (P-channel)" },
  { pattern: /\bnpn\b|нпн/, name: "BJTs (NPN)" },
  { pattern: /\bpnp\b|пнп/, name: "BJTs (PNP)" },
  { pattern: /компаратор|comparator/, name: "Comparators" },
  { pattern: /операцион|op-?amp|\bоу\b/, name: "Op-amps" },
  { pattern: /резистор|resistor/, name: "Resistors" },
  { pattern: /керамическ|mlcc|ceramic cap/, name: "Ceramic capacitors (MLCC)" },
  { pattern: /электролит/, name: "Electrolytic capacitors" },
  { pattern: /тантал/, name: "Tantalum capacitors" },
  { pattern: /конденс|capacitor/, name: "Ceramic capacitors (MLCC)" },
  { pattern: /конденс|capacitor/, name: "Electrolytic capacitors" },
  { pattern: /конденс|capacitor/, name: "Tantalum capacitors" },
  { pattern: /индукт|дроссел|inductor/, name: "Inductors" },
  { pattern: /шоттки|schottky/, name: "Schottky diodes" },
  { pattern: /стабилитрон|zener/, name: "Zener diodes" },
  { pattern: /светодиод|\bled\b/, name: "LEDs" },
  { pattern: /микроконтрол|\bmcu\b/, name: "Microcontrollers" },
  { pattern: /диод|diode/, name: "Rectifier diodes" },
  { pattern: /транзистор|transistor|\bbjt\b/, name: "BJTs (NPN)" },
  { pattern: /транзистор|transistor|\bbjt\b/, name: "BJTs (PNP)" },
];

const SUPPLY_CATEGORIES = new Set([
  "Comparators",
  "Op-amps",
  "Logic ICs",
  "Microcontrollers",
  "Voltage regulators (linear)",
  "Voltage regulators (switching)",
  "Gate drivers",
]);

function normalize(text: string) {
  return text.toLowerCase().replaceAll("ё", "е");
}

function modeBefore(source: string, index: number): CompareMode {
  const before = source.slice(Math.max(0, index - 24), index).toLowerCase().replaceAll("ё", "е");
  if (/не более|не больше|at most|maximum|<=|≤/.test(before)) return "atMost";
  if (/не менее|минимум|хотя бы|at least|minimum|>=|≥/.test(before)) return "atLeast";
  return "auto";
}

function pushQuantity(list: ParsedQuantity[], item: ParsedQuantity) {
  const key = `${item.kind}:${item.si}:${item.mode}`;
  if (list.some((existing) => `${existing.kind}:${existing.si}:${existing.mode}` === key)) return;
  list.push(item);
}

function remove(list: string[], ...names: string[]) {
  for (const name of names) {
    const index = list.indexOf(name);
    if (index >= 0) list.splice(index, 1);
  }
}

export function parseSpecQuery(raw: string): SpecQuery {
  const text = normalize(raw);
  const categories: string[] = [];
  for (const entry of CATEGORIES) {
    if (entry.pattern.test(text) && !categories.includes(entry.name)) categories.push(entry.name);
  }
  if (/\bnpn\b|нпн/.test(text)) {
    const broad = categories.indexOf("BJTs (PNP)");
    if (broad >= 0 && categories.includes("BJTs (NPN)")) categories.splice(broad, 1);
  }
  if (/\bpnp\b|пнп/.test(text)) {
    const broad = categories.indexOf("BJTs (NPN)");
    if (broad >= 0 && categories.includes("BJTs (PNP)") && /\b(транзистор|transistor|bjt)\b/.test(text)) {
      categories.splice(broad, 1);
    }
  }
  if (/шоттки|schottky|стабилитрон|zener|светодиод/.test(text)) {
    const generic = categories.indexOf("Rectifier diodes");
    if (generic >= 0) categories.splice(generic, 1);
  }
  if (/керамическ|mlcc|ceramic/.test(text)) {
    remove(categories, "Electrolytic capacitors", "Tantalum capacitors");
  } else if (/электролит/.test(text)) {
    remove(categories, "Ceramic capacitors (MLCC)", "Tantalum capacitors");
  } else if (/тантал/.test(text)) {
    remove(categories, "Ceramic capacitors (MLCC)", "Electrolytic capacitors");
  }

  const quantities: ParsedQuantity[] = [];
  const consumed: [number, number][] = [];
  const unitPattern = /(\d+(?:[.,]\d+)?)\s*(к|k|мк|µ|μ|u|н|n|п|p|м|m)?\s*(вольт\w*|ампер\w*|фарад\w*|ватт\w*|ом(?:а|ов)?|ohm\w*|в|v|а|a|ф|f|вт|w|ω)/gi;
  for (const match of raw.matchAll(unitPattern)) {
    const number = Number(match[1].replace(",", "."));
    if (!Number.isFinite(number)) continue;
    const prefixRaw = match[2] ?? "";
    const prefix = prefixRaw.toLowerCase().replace("µ", "u").replace("μ", "u");
    const unitWord = match[3].toLowerCase().replaceAll("ё", "е");
    const kind = unitKind(unitWord);
    if (!kind) continue;
    const megaOhm = kind === "resistance" && /^[MМ]$/.test(prefixRaw);
    const si = number * (megaOhm ? 1e6 : prefixFactor(prefix, kind));
    const mode = modeBefore(raw, match.index ?? 0);
    pushQuantity(quantities, { kind, si, mode, label: formatQuantity(kind, si, mode) });
    consumed.push([match.index ?? 0, (match.index ?? 0) + match[0].length]);
  }

  const shorthand = /(?:^|[^\d.,])(\d+(?:[.,]\d+)?)(k|к|m|м)(?![a-zа-яё0-9])/gi;
  for (const match of raw.matchAll(shorthand)) {
    const start = (match.index ?? 0) + match[0].indexOf(match[1]);
    if (consumed.some(([from, to]) => start >= from && start < to)) continue;
    const number = Number(match[1].replace(",", "."));
    const prefix = match[2].toLowerCase();
    const factor = prefix === "k" || prefix === "к" ? 1e3 : prefix === "m" || prefix === "м" ? 1e6 : 1;
    const mode = modeBefore(raw, start);
    pushQuantity(quantities, { kind: "resistance", si: number * factor, mode, label: formatQuantity("resistance", number * factor, mode) });
  }

  return {
    categories,
    quantities,
    supply: /питан|питающ|supply|\bvcc\b|\bvdd\b/.test(text),
    stockOnly: /только в наличии|in stock only|on hand only/.test(text),
  };
}

function unitKind(unit: string): QuantityKind | null {
  if (/^в$|вольт|^v$/.test(unit)) return "voltage";
  if (/^а$|ампер|^a$/.test(unit)) return "current";
  if (/ом|ohm|ω/.test(unit)) return "resistance";
  if (/^ф$|фарад|^f$/.test(unit)) return "capacitance";
  if (/^w$|ватт|^вт$/.test(unit)) return "power";
  return null;
}

function prefixFactor(prefix: string, kind: QuantityKind): number {
  if (!prefix) return 1;
  if (prefix === "к" || prefix === "k") return 1e3;
  if (prefix === "мк" || prefix === "u") return 1e-6;
  if (prefix === "н" || prefix === "n") return 1e-9;
  if (prefix === "п" || prefix === "p") return 1e-12;
  if (prefix === "м" || prefix === "m") return kind === "resistance" ? 1e-3 : 1e-3;
  return 1;
}

export function formatSi(kind: QuantityKind, si: number) {
  if (kind === "resistance") {
    if (si >= 1e6) return `${trim(si / 1e6)} MΩ`;
    if (si >= 1e3) return `${trim(si / 1e3)} kΩ`;
    return `${trim(si)} Ω`;
  }
  if (kind === "capacitance") {
    if (si >= 1e-3) return `${trim(si * 1e3)} mF`;
    if (si >= 1e-6) return `${trim(si * 1e6)} µF`;
    if (si >= 1e-9) return `${trim(si * 1e9)} nF`;
    return `${trim(si * 1e12)} pF`;
  }
  if (kind === "current") {
    if (si < 1) return `${trim(si * 1e3)} mA`;
    return `${trim(si)} A`;
  }
  if (kind === "power") return si < 1 ? `${trim(si * 1e3)} mW` : `${trim(si)} W`;
  return `${trim(si)} V`;
}

function formatQuantity(kind: QuantityKind, si: number, mode: CompareMode) {
  const value = formatSi(kind, si);
  if (mode === "atLeast") return `at least ${value}`;
  if (mode === "atMost") return `at most ${value}`;
  if (mode === "about") return value;
  return value;
}

function trim(value: number) {
  return String(Math.round(value * 1000) / 1000);
}

export function describeSpecQuery(query: SpecQuery) {
  if (query.quantities.length === 0 && query.categories.length === 0) return "";
  const subject = query.categories.length > 0 ? query.categories.join(" or ") : "Any part";
  const limits = query.quantities.map((item) => {
    if (wantsSupplyWindow(query) && item.kind === "voltage") return `runs at ${formatSi("voltage", item.si)}`;
    if (item.mode === "atMost") return `at most ${formatSi(item.kind, item.si)}`;
    if (item.mode === "about") return formatSi(item.kind, item.si);
    if (item.kind === "resistance" || item.kind === "capacitance") {
      return item.mode === "atLeast" ? `at least ${formatSi(item.kind, item.si)}` : formatSi(item.kind, item.si);
    }
    return `at least ${formatSi(item.kind, item.si)}`;
  });
  return [subject, ...limits].join(" · ");
}

export function wantsSupplyWindow(query: SpecQuery) {
  return query.supply || query.categories.some((name) => SUPPLY_CATEGORIES.has(name));
}

export function isSpecQuery(query: SpecQuery) {
  return query.quantities.length > 0;
}
