"use client";

import { useState, type ReactNode } from "react";
import { SearchAsideGrid } from "@/components/search-aside-grid";
import type { TableColumnChoice } from "@/lib/table-column-visibility";

export function TableColumnsPicker({
  columns,
  visible,
  explicit,
  remountKey,
  title,
}: {
  columns: TableColumnChoice[];
  visible: Set<string>;
  explicit: boolean;
  remountKey: string;
  title?: ReactNode;
}) {
  const [submitExplicit, setSubmitExplicit] = useState(explicit);

  return (
    <fieldset key={remountKey} className="grid gap-2">
      {title ? <legend className="sr-only">{title}</legend> : null}
      {submitExplicit ? <input type="hidden" name="tcols" value="1" /> : null}
      <SearchAsideGrid cols={2}>
        {columns.map((column) => (
          <label key={column.key} className="flex min-w-0 items-center gap-2 text-sm">
            <input
              type="checkbox"
              className="shrink-0"
              name="tcol"
              value={column.key}
              defaultChecked={visible.has(column.key)}
              onChange={() => setSubmitExplicit(true)}
            />
            <span className="min-w-0">{column.label}</span>
          </label>
        ))}
      </SearchAsideGrid>
    </fieldset>
  );
}