import { Field, SelectInput } from "@/components/ui";

export type SortMode = "components" | "finder" | "stock" | "batteries";

const OPTIONS: Record<SortMode, { value: string; label: string }[]> = {
  finder: [
    { value: "name_asc", label: "Name (A–Z)" },
    { value: "name_desc", label: "Name (Z–A)" },
    { value: "manufacturer", label: "Manufacturer (A–Z)" },
    { value: "newest", label: "Newest first" },
    { value: "stock_desc", label: "On hand (high → low)" },
    { value: "stock_asc", label: "On hand (low → high)" },
  ],
  components: [
    { value: "name_asc", label: "Name (A–Z)" },
    { value: "name_desc", label: "Name (Z–A)" },
    { value: "manufacturer", label: "Manufacturer (A–Z)" },
    { value: "newest", label: "Newest first" },
    { value: "stock_desc", label: "On hand (high → low)" },
    { value: "stock_asc", label: "On hand (low → high)" },
  ],
  stock: [
    { value: "name_asc", label: "Part name (A–Z)" },
    { value: "name_desc", label: "Part name (Z–A)" },
    { value: "location_asc", label: "Location (A–Z)" },
    { value: "location_desc", label: "Location (Z–A)" },
    { value: "qty_desc", label: "Qty here (high → low)" },
    { value: "qty_asc", label: "Qty here (low → high)" },
    { value: "total_desc", label: "Total on hand (high → low)" },
    { value: "total_asc", label: "Total on hand (low → high)" },
  ],
  batteries: [
    { value: "code_asc", label: "Cell code (A–Z)" },
    { value: "code_desc", label: "Cell code (Z–A)" },
    { value: "model_asc", label: "Model (A–Z)" },
    { value: "capacity_desc", label: "Latest capacity (high → low)" },
    { value: "capacity_asc", label: "Latest capacity (low → high)" },
    { value: "retention_desc", label: "Retention (high → low)" },
    { value: "retention_asc", label: "Retention (low → high)" },
    { value: "acquired_desc", label: "Acquired (newest)" },
    { value: "status_asc", label: "Status" },
  ],
};

export function SortField({ mode, value }: { mode: SortMode; value: string }) {
  const options = OPTIONS[mode];
  const current = options.some((option) => option.value === value) ? value : options[0]!.value;
  return (
    <Field label="Sort">
      <SelectInput name="sort" defaultValue={current}>
        {options.map((option) => (
          <option key={option.value} value={option.value}>{option.label}</option>
        ))}
      </SelectInput>
    </Field>
  );
}