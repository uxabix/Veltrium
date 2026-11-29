export type SpecPlacement = {
  group: string;
  importance: "primary" | "secondary";
  sort: number;
};

export function specPlacement(definition: { code: string; label: string; unit: string | null }): SpecPlacement {
  const code = definition.code.toLowerCase();
  const label = definition.label.toLowerCase();
  const unit = (definition.unit ?? "").replace(/\s+/g, "").toLowerCase().replace("µ", "u").replace("μ", "u").replace("ω", "ohm");
  const text = `${code} ${label}`;

  const parasitic =
    /c_iss|c_oss|c_rss|c_ob|c_io|_cob|_ciss|_coss|_crss|_cd\b/.test(code) ||
    /output capacitance|input capacitance|reverse transfer|junction capacitance|i\/o capacitance/.test(label);
  if (parasitic) return { group: "Parasitic capacitances", importance: "secondary", sort: 80 };

  if (/thermal|rth|junction-ambient|junction-case/.test(text) || unit.includes("c/w")) {
    return { group: "Thermal", importance: "secondary", sort: 90 };
  }
  if (/noise/.test(text)) return { group: "Noise", importance: "secondary", sort: 85 };
  if (/peak|pulse/.test(text)) return { group: "Peak ratings", importance: "secondary", sort: 70 };
  if (/tcr|temp\. coeff|temperature coefficient/.test(text)) {
    return { group: "Temperature coefficients", importance: "secondary", sort: 75 };
  }
  if (code.endsWith("hfe_max") || /h_fe \(max\)/.test(label)) {
    return { group: "Gain", importance: "secondary", sort: 45 };
  }

  if (/power dissipation|rated power|p_d|p_z/.test(text)) {
    return { group: "Power", importance: "primary", sort: 10 };
  }
  if (/breakdown|v_ceo|v_cbo|v_ebo|vceo|vcbo|vebo|v_ds|bvdss|reverse voltage/.test(text)) {
    return { group: "Breakdown voltages", importance: "primary", sort: 20 };
  }
  if (/collector current|drain current|continuous current|forward current|i_c |i_d /.test(text)) {
    return { group: "Current", importance: "primary", sort: 30 };
  }
  if (/h_fe|hfe|current gain|transconductance/.test(text)) {
    return { group: "Gain", importance: "primary", sort: 40 };
  }
  if (/v_ce\(sat\)|vcesat|r_ds|rds\(on\)|on-resistance|saturation/.test(text)) {
    return { group: "On-state", importance: "primary", sort: 50 };
  }
  if (/transition frequency|f_t|switching/.test(text) || unit === "mhz" || unit === "ghz") {
    return { group: "Speed", importance: "primary", sort: 60 };
  }
  if ((unit.endsWith("ohm") || /resistance/.test(text)) && !/thermal/.test(text)) {
    return { group: "Resistance", importance: "primary", sort: 10 };
  }
  if (unit === "uf" || unit === "nf" || (label.includes("capacitance") && unit !== "pf")) {
    return { group: "Capacitance", importance: "primary", sort: 10 };
  }
  if (unit === "v" || unit === "mv" || unit === "kv") return { group: "Voltage", importance: "primary", sort: 20 };
  if (unit === "a" || unit === "ma") return { group: "Current", importance: "primary", sort: 30 };
  if (unit === "%") return { group: "Tolerance", importance: "primary", sort: 15 };
  return { group: "Other ratings", importance: "primary", sort: 100 };
}
