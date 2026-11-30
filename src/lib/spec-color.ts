export type SpecTone = {
  field: string;
  chip: string;
  card: string;
};

function tone(name: string): SpecTone {
  return {
    field: `tone-${name} tone-field border-l-4`,
    chip: `tone-${name} tone-chip rounded border`,
    card: `tone-${name} tone-card border-l-4`,
  };
}

const resistance = tone("resistance");
const capacitance = tone("capacitance");
const voltage = tone("voltage");
const current = tone("current");
const power = tone("power");
const temperature = tone("temperature");
const frequency = tone("frequency");
const ratio = tone("ratio");
const charge = tone("charge");
const plain = tone("plain");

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
