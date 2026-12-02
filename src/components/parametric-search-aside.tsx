import { Filter } from "lucide-react";
import type { ReactNode } from "react";
import { FinderCriteria } from "@/components/finder-criteria";
import { PartImagesSearchField } from "@/components/part-images-search-field";
import { readShowPartImages } from "@/lib/part-list-images";
import { QuantityRangeFields } from "@/components/quantity-range";
import { SearchPanelActions } from "@/components/search-panel-actions";
import { Field, SelectInput, TextInput } from "@/components/ui";
import { SortField, type SortMode } from "@/components/sort-field";
import { categoryPath } from "@/server/catalog";
import type { FinderConstraint } from "@/server/finder";
import type { ParametricScope } from "@/lib/parametric-search";

type CategoryRow = { id: number; parentId: number | null; name: string };
type DefinitionRow = {
  id: number;
  code: string;
  label: string;
  unit: string | null;
  dataType: string;
  categoryId: number | null;
  options: { id: number; value: string }[];
};

export function ParametricSearchAside({
  action,
  clearHref,
  scope,
  searchParams,
  categories,
  definitions,
  batteryDefinitions,
  packages,
  batteryPackages,
  chemistries,
  categoryIds,
  constraints,
  includeBatteryModels,
  includeBatteryCells,
  extra,
  children,
  quantityMinLabel,
  quantityMaxLabel,
  sortMode,
}: {
  action: string;
  clearHref: string;
  scope: ParametricScope;
  searchParams: Record<string, string | string[] | undefined>;
  categories: CategoryRow[];
  definitions: DefinitionRow[];
  batteryDefinitions: DefinitionRow[];
  packages: string[];
  batteryPackages: string[];
  chemistries: string[];
  categoryIds: number[];
  constraints: FinderConstraint[];
  includeBatteryModels: boolean;
  includeBatteryCells: boolean;
  extra?: ReactNode;
  children?: ReactNode;
  quantityMinLabel?: string;
  quantityMaxLabel?: string;
  sortMode?: SortMode;
}) {
  const read = (key: string) => (Array.isArray(searchParams[key]) ? searchParams[key][0] : searchParams[key]) ?? "";
  const stock = read("stock") || "any";
  const showArchived = scope === "components" || scope === "all";
  const qtyMinLabel = quantityMinLabel ?? (scope === "batteries" ? "Cells in lab from" : scope === "components" ? "On hand from" : "Quantity from");
  const qtyMaxLabel = quantityMaxLabel ?? (scope === "batteries" ? "Cells in lab to" : scope === "components" ? "On hand to" : "Quantity to");

  return (
    <form action={action} method="get" className="grid min-w-0 gap-4 rounded-lg border border-line bg-panel p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-2 text-sm font-medium">
          <Filter className="h-4 w-4" /> Search
        </p>
        <SearchPanelActions clearHref={clearHref} />
      </div>
      <div className="grid gap-3">
        <Field label="Text">
          <TextInput name="q" defaultValue={read("q")} placeholder={scope === "batteries" ? "Code, model, chemistry..." : "Name, MPN, description"} />
        </Field>
        {scope !== "batteries" ? (
          <Field label="Manufacturer">
            <TextInput name="manufacturer" defaultValue={read("manufacturer")} placeholder="Contains…" />
          </Field>
        ) : null}
        <Field label="Stock">
          <SelectInput name="stock" defaultValue={stock}>
            <option value="any">Any</option>
            <option value="in">In stock / in lab</option>
            <option value="out">None on hand</option>
          </SelectInput>
        </Field>
        <QuantityRangeFields min={read("qtyMin")} max={read("qtyMax")} minLabel={qtyMinLabel} maxLabel={qtyMaxLabel} />
      </div>
      {extra}
      {showArchived ? (
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="archived" value="1" defaultChecked={read("archived") === "1"} />
          Include archived
        </label>
      ) : null}
      {scope === "components" ? <PartImagesSearchField defaultOn={readShowPartImages(searchParams)} /> : null}
      {[...Object.entries(searchParams)]
        .filter(([key]) => ["view", "status", "chemistry", "pack", "tab", "location", "level", "page", "pageSize"].includes(key))
        .map(([key, value]) => {
          const values = Array.isArray(value) ? value : [value ?? ""];
          return values.map((item, index) => (
            <input key={`${key}-${index}`} type="hidden" name={key} value={item} />
          ));
        })}
      <FinderCriteria
        scope={scope === "all" ? "all" : scope}
        categories={categories.map((category) => ({
          id: category.id,
          parentId: category.parentId,
          path: categoryPath(categories, category.id),
        }))}
        definitions={definitions}
        batteryDefinitions={batteryDefinitions}
        packages={packages}
        batteryPackages={batteryPackages}
        chemistries={chemistries}
        initialTypeIds={categoryIds}
        initialPackages={Array.isArray(searchParams.pkg) ? searchParams.pkg : searchParams.pkg ? [searchParams.pkg] : []}
        initialChemistries={Array.isArray(searchParams.chem) ? searchParams.chem : searchParams.chem ? [searchParams.chem] : []}
        initialBatteryModels={includeBatteryModels}
        initialBatteryCells={includeBatteryCells}
        constraints={constraints}
      />
      {sortMode ? <SortField mode={sortMode} value={read("sort") || "name_asc"} /> : null}
      {children}
      <SearchPanelActions clearHref={clearHref} />
    </form>
  );
}