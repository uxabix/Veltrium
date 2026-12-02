"use client";

import { Field, TextInput } from "@/components/ui";
import { searchAsideGridCols, useSearchAsideSidebarWidth } from "@/components/search-aside-compact";

export function QuantityRangeFields({
  min,
  max,
  minLabel = "Quantity from",
  maxLabel = "Quantity to",
}: {
  min?: string;
  max?: string;
  minLabel?: string;
  maxLabel?: string;
}) {
  const sidebarWidth = useSearchAsideSidebarWidth();
  return (
    <div className={`grid gap-3 ${searchAsideGridCols(sidebarWidth, 2)}`}>
      <Field label={minLabel}>
        <TextInput name="qtyMin" defaultValue={min ?? ""} inputMode="decimal" className="font-mono" placeholder="At least" />
      </Field>
      <Field label={maxLabel}>
        <TextInput name="qtyMax" defaultValue={max ?? ""} inputMode="decimal" className="font-mono" placeholder="At most" />
      </Field>
    </div>
  );
}