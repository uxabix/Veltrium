export type SpecTone = {
  field: string;
  chip: string;
  card: string;
};

const resistance: SpecTone = {
  field: "border-l-4 border-l-amber-500 bg-amber-50",
  chip: "border border-amber-200 bg-amber-50 text-amber-950",
  card: "border-l-4 border-l-amber-500 bg-amber-50",
};
const capacitance: SpecTone = {
  field: "border-l-4 border-l-blue-600 bg-blue-50",
  chip: "border border-blue-200 bg-blue-50 text-blue-950",
  card: "border-l-4 border-l-blue-600 bg-blue-50",
};
const voltage: SpecTone = {
  field: "border-l-4 border-l-emerald-600 bg-emerald-50",
  chip: "border border-emerald-200 bg-emerald-50 text-emerald-950",
  card: "border-l-4 border-l-emerald-600 bg-emerald-50",
};
const current: SpecTone = {
  field: "border-l-4 border-l-rose-600 bg-rose-50",
  chip: "border border-rose-200 bg-rose-50 text-rose-950",
  card: "border-l-4 border-l-rose-600 bg-rose-50",
};
const power: SpecTone = {
  field: "border-l-4 border-l-orange-500 bg-orange-50",
  chip: "border border-orange-200 bg-orange-50 text-orange-950",
  card: "border-l-4 border-l-orange-500 bg-orange-50",
};
const temperature: SpecTone = {
  field: "border-l-4 border-l-sky-500 bg-sky-50",
  chip: "border border-sky-200 bg-sky-50 text-sky-950",
  card: "border-l-4 border-l-sky-500 bg-sky-50",
};
const frequency: SpecTone = {
  field: "border-l-4 border-l-violet-600 bg-violet-50",
  chip: "border border-violet-200 bg-violet-50 text-violet-950",
  card: "border-l-4 border-l-violet-600 bg-violet-50",
};
const ratio: SpecTone = {
  field: "border-l-4 border-l-stone-500 bg-stone-50",
  chip: "border border-stone-200 bg-stone-50 text-stone-900",
  card: "border-l-4 border-l-stone-500 bg-stone-50",
};
const charge: SpecTone = {
  field: "border-l-4 border-l-indigo-600 bg-indigo-50",
  chip: "border border-indigo-200 bg-indigo-50 text-indigo-950",
  card: "border-l-4 border-l-indigo-600 bg-indigo-50",
};
const plain: SpecTone = {
  field: "border-l-4 border-l-slate-300 bg-white",
  chip: "border border-slate-200 bg-slate-50 text-slate-800",
  card: "border border-line bg-panel",
};

function normalized(value: string) {
  return value.replace(/\s+/g, "").toLowerCase().replace("ω", "ohm").replace("µ", "u").replace("μ", "u");
}

export function specTone(input: { unit?: string | null; label?: string; code?: string }): SpecTone {
  const unit = normalized(input.unit ?? "");
  const text = normalized(`${input.code ?? ""} ${input.label ?? ""}`);
  if (unit === "%" || text.includes("tolerance") || text.includes("retention")) return ratio;
  if (unit.endsWith("ohm") || text.includes("resistance")) return resistance;
  if (unit === "uf" || unit === "nf" || unit === "pf" || unit === "f" || text.includes("capacitance")) return capacitance;
  if (unit === "mah" || unit === "ah" || unit === "wh" || text.includes("capacity") || text.includes("energy")) return charge;
  if (unit === "v" || unit === "mv" || unit === "kv" || text.includes("voltage")) return voltage;
  if (unit === "a" || unit === "ma" || unit === "ua" || text.includes("current")) return current;
  if (unit === "w" || unit === "mw" || text.includes("power")) return power;
  if (unit.includes("deg") || unit === "c" || unit === "oc" || text.includes("temp")) return temperature;
  if (unit.endsWith("hz") || text.includes("frequency")) return frequency;
  return plain;
}
