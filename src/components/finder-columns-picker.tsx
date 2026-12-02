"use client";

import { useState } from "react";
import { SearchAsideGrid } from "@/components/search-aside-grid";
import type { FinderColumn } from "@/server/finder";

export function FinderColumnsPicker({
  remountKey,
  explicitColumns,
  showManufacturer,
  showPartNumber,
  showType,
  showStock,
  specColumns,
  visibleSpecIds,
}: {
  remountKey: string;
  explicitColumns: boolean;
  showManufacturer: boolean;
  showPartNumber: boolean;
  showType: boolean;
  showStock: boolean;
  specColumns: FinderColumn[];
  visibleSpecIds: Set<number>;
}) {
  const [submitExplicit, setSubmitExplicit] = useState(explicitColumns);

  return (
    <fieldset key={remountKey} className="grid gap-2">
      {submitExplicit ? <input type="hidden" name="cols" value="1" /> : null}
      <SearchAsideGrid cols={3}>
        <label className="flex min-w-0 items-center gap-2 text-sm">
          <input
            type="checkbox"
            name="show"
            value="manufacturer"
            defaultChecked={showManufacturer}
            onChange={() => setSubmitExplicit(true)}
          />
          Manufacturer
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            name="show"
            value="mpn"
            defaultChecked={showPartNumber}
            onChange={() => setSubmitExplicit(true)}
          />
          Manufacturer part number
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            name="show"
            value="type"
            defaultChecked={showType}
            onChange={() => setSubmitExplicit(true)}
          />
          Type
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            name="show"
            value="stock"
            defaultChecked={showStock}
            onChange={() => setSubmitExplicit(true)}
          />
          On hand
        </label>
        {specColumns.map((column) => (
          <label key={column.id} className="flex min-w-0 items-start gap-2 text-sm">
            <input
              type="checkbox"
              className="mt-0.5 shrink-0"
              name="col"
              value={column.id}
              defaultChecked={visibleSpecIds.has(column.id)}
              onChange={() => setSubmitExplicit(true)}
            />
            <span className="min-w-0 break-words">
              {column.label}
              {column.unit ? ` (${column.unit})` : ""}
            </span>
          </label>
        ))}
      </SearchAsideGrid>
    </fieldset>
  );
}