import { asc, eq } from "drizzle-orm";
import type { AppDatabase } from "@/db/client";
import { attributeDefinitions, componentAttributeValues, componentCategories, components, stockLots } from "@/db/schema";
import { addNumbers, compareNumbers } from "@/server/numeric";
import {
  describeSpecQuery,
  isSpecQuery,
  parseSpecQuery,
  wantsSupplyWindow,
  type CompareMode,
  type QuantityKind,
} from "@/lib/spec-query";

type Role = "ratingVoltage" | "ratingCurrent" | "supplyMin" | "supplyMax" | "zener" | "resistance" | "capacitance" | "power" | "other";
type Stored = { role: Role; si: number; label: string; shown: string };
type SpecHit = { kind: string; title: string; detail: string; href: string };

export async function searchBySpecification(db: AppDatabase, rawQuery: string, limit: number): Promise<{ hits: SpecHit[]; interpretation: string }> {
  const parsed = parseSpecQuery(rawQuery);
  if (!isSpecQuery(parsed)) return { hits: [], interpretation: "" };
  const interpretation = describeSpecQuery(parsed);

  const [categories, definitions, values, parts, lots] = await Promise.all([
    db.select({ id: componentCategories.id, name: componentCategories.name }).from(componentCategories),
    db.select({
      id: attributeDefinitions.id,
      code: attributeDefinitions.code,
      label: attributeDefinitions.label,
      unit: attributeDefinitions.unit,
      dataType: attributeDefinitions.dataType,
    }).from(attributeDefinitions).where(eq(attributeDefinitions.subject, "component")),
    db.select({
      componentId: componentAttributeValues.componentId,
      definitionId: componentAttributeValues.attributeDefinitionId,
      valueNumber: componentAttributeValues.valueNumber,
    }).from(componentAttributeValues),
    db.select({
      id: components.id,
      name: components.name,
      manufacturer: components.manufacturer,
      manufacturerPartNumber: components.manufacturerPartNumber,
      categoryId: components.categoryId,
      lifecycle: components.lifecycle,
    }).from(components).orderBy(asc(components.name)),
    db.select({ componentId: stockLots.componentId, quantity: stockLots.quantity }).from(stockLots),
  ]);

  const categoryName = new Map(categories.map((category) => [category.id, category.name]));
  const allowed = new Set(parsed.categories);
  const definitionById = new Map(definitions.map((definition) => [definition.id, definition]));
  const byComponent = new Map<number, Stored[]>();
  for (const value of values) {
    if (!value.valueNumber) continue;
    const definition = definitionById.get(value.definitionId);
    if (!definition || definition.dataType !== "number") continue;
    const role = attributeRole(definition.code, definition.label, definition.unit);
    if (role === "other") continue;
    const si = storedToSi(value.valueNumber, definition.unit);
    if (si === null) continue;
    const bucket = byComponent.get(value.componentId) ?? [];
    bucket.push({ role, si, label: definition.label, shown: `${definition.label} ${trimNumber(value.valueNumber)} ${definition.unit ?? ""}`.trim() });
    byComponent.set(value.componentId, bucket);
  }
  const onHand = new Map<number, string>();
  for (const lot of lots) onHand.set(lot.componentId, addNumbers(onHand.get(lot.componentId) ?? "0", lot.quantity));

  const hits: SpecHit[] = [];
  for (const part of parts) {
    if (part.lifecycle === "archived") continue;
    const category = part.categoryId ? categoryName.get(part.categoryId) ?? "" : "";
    if (allowed.size > 0 && !allowed.has(category)) continue;
    const specs = byComponent.get(part.id) ?? [];
    if (!matches(parsed, specs)) continue;
    const stock = onHand.get(part.id) ?? "0";
    const owned = compareNumbers(stock, "0") > 0;
    if (parsed.stockOnly && !owned) continue;
    const matched = specs.filter((spec) => parsed.quantities.some((quantity) => relevant(quantity.kind, spec.role, parsed))).map((spec) => spec.shown);
    hits.push({
      kind: owned ? "On hand" : "Catalog",
      title: part.name,
      detail: [category, part.manufacturer, part.manufacturerPartNumber, ...matched, owned ? `${stock} on hand` : "not in stock"].filter(Boolean).join(" · "),
      href: `/catalog/${part.id}`,
    });
  }
  hits.sort((left, right) => (left.kind === right.kind ? left.title.localeCompare(right.title) : left.kind === "On hand" ? -1 : 1));
  return { hits: hits.slice(0, limit), interpretation };
}

function matches(query: ReturnType<typeof parseSpecQuery>, specs: Stored[]) {
  const supply = wantsSupplyWindow(query);
  return query.quantities.every((quantity) => {
    if (quantity.kind === "voltage" && supply && specs.some((spec) => spec.role === "supplyMin" || spec.role === "supplyMax")) {
      const min = specs.find((spec) => spec.role === "supplyMin");
      const max = specs.find((spec) => spec.role === "supplyMax");
      if (min && quantity.si < min.si) return false;
      if (max && quantity.si > max.si) return false;
      return Boolean(min || max);
    }
    const role = preferredRole(quantity.kind, specs);
    const candidates = specs.filter((spec) => spec.role === role);
    if (candidates.length === 0) return false;
    const spec = candidates[0];
    return compare(spec.si, quantity.si, resolvedMode(quantity.kind, quantity.mode, role));
  });
}

function relevant(kind: QuantityKind, role: Role, query: ReturnType<typeof parseSpecQuery>) {
  if (kind === "voltage" && wantsSupplyWindow(query)) return role === "supplyMin" || role === "supplyMax" || role === "ratingVoltage" || role === "zener";
  return role === preferredRole(kind, []);
}

function preferredRole(kind: QuantityKind, specs: Stored[] = []): Role {
  if (kind === "voltage") {
    if (specs.some((spec) => spec.role === "ratingVoltage")) return "ratingVoltage";
    if (specs.some((spec) => spec.role === "zener")) return "zener";
    return "ratingVoltage";
  }
  if (kind === "current") return "ratingCurrent";
  if (kind === "resistance") return "resistance";
  if (kind === "capacitance") return "capacitance";
  if (kind === "power") return "power";
  return "other";
}

function resolvedMode(kind: QuantityKind, mode: CompareMode, role: Role): CompareMode {
  if (mode !== "auto") return mode;
  if (role === "zener" || kind === "resistance" || kind === "capacitance") return "about";
  return "atLeast";
}

function compare(actual: number, expected: number, mode: CompareMode) {
  if (mode === "atMost") return actual <= expected * 1.0000001;
  if (mode === "about") return Math.abs(actual - expected) <= Math.max(Math.abs(expected) * 0.02, 1e-12);
  return actual >= expected * 0.999999;
}

export function attributeRole(code: string, label: string, unit: string | null): Role {
  const text = `${code} ${label}`.toLowerCase();
  const family = unitFamily(unit);
  if (/min\. supply|minimum supply|vcc_min|vdd_min/.test(text)) return "supplyMin";
  if (/max\. supply|maximum supply|vcc_max|vdd_max/.test(text)) return "supplyMax";
  if (/zener voltage \(v_z\b/.test(text)) return "zener";
  if (family === "v" && /vceo|v_ds|vds|reverse voltage \(v_r|rated voltage|working voltage/.test(text) && !/sat|ebo|offset|forward voltage|leakage/.test(text)) {
    return "ratingVoltage";
  }
  if (family === "a" && /collector current|drain current|forward current/.test(text) && !/peak|surge|leakage|supply current/.test(text)) {
    return "ratingCurrent";
  }
  if (family === "ohm" && (code === "resistance" || label.toLowerCase() === "resistance") && !/thermal|dcr|esr/.test(text)) return "resistance";
  if (family === "f" && /capacitance/.test(label.toLowerCase()) && !/output capacitance|input capacitance|junction capacitance|parasitic/.test(text)) {
    return "capacitance";
  }
  if (family === "w" && /rated power|power dissipation/.test(text) && !/peak|pulse/.test(text)) return "power";
  return "other";
}

function unitFamily(unit: string | null) {
  const normalized = (unit ?? "").toLowerCase().replace("µ", "u").replace("μ", "u").replace("ω", "ohm").replace("Ω", "ohm");
  if (normalized.includes("ohm")) return "ohm";
  if (normalized.endsWith("v")) return "v";
  if (normalized.endsWith("a")) return "a";
  if (normalized.endsWith("f")) return "f";
  if (normalized.endsWith("w")) return "w";
  return "other";
}

function storedToSi(value: string, unit: string | null) {
  const normalized = (unit ?? "").toLowerCase().replace("µ", "u").replace("μ", "u").replace("ω", "ohm").replace("Ω", "ohm");
  const factors: Record<string, number> = {
    v: 1, mv: 1e-3, kv: 1e3,
    a: 1, ma: 1e-3, ua: 1e-6,
    ohm: 1, mohm: 1e-3, kohm: 1e3,
    f: 1, mf: 1e-3, uf: 1e-6, nf: 1e-9, pf: 1e-12,
    w: 1, mw: 1e-3,
  };
  const factor = factors[normalized];
  if (!factor) return null;
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric * factor : null;
}

function trimNumber(value: string) {
  return value.replace(/(\.\d*?)0+$/, "$1").replace(/\.$/, "");
}
