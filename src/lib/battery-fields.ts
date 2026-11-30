export const BATTERY_FIELDS = [
  { id: -1, code: "nominal_voltage", label: "Nominal voltage", unit: "V", dataType: "number" as const, categoryId: null, options: [] as { id: number; value: string }[] },
  { id: -2, code: "nominal_capacity", label: "Nominal capacity", unit: "mAh", dataType: "number" as const, categoryId: null, options: [] },
  { id: -3, code: "max_charge_voltage", label: "Max charge voltage", unit: "V", dataType: "number" as const, categoryId: null, options: [] },
  { id: -4, code: "cutoff_voltage", label: "Cutoff voltage", unit: "V", dataType: "number" as const, categoryId: null, options: [] },
  { id: -5, code: "max_charge_current", label: "Max charge current", unit: "A", dataType: "number" as const, categoryId: null, options: [] },
  { id: -6, code: "max_discharge_current", label: "Max discharge current", unit: "A", dataType: "number" as const, categoryId: null, options: [] },
  { id: -7, code: "chemistry", label: "Chemistry", unit: null, dataType: "text" as const, categoryId: null, options: [] },
  { id: -8, code: "form_factor", label: "Form factor", unit: null, dataType: "text" as const, categoryId: null, options: [] },
];
