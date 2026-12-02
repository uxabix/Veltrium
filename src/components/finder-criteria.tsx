"use client";

import { useMemo, useState, type ReactNode } from "react";
import { ChevronRight } from "lucide-react";
import { searchAsideGridCols, useSearchAsideSidebarWidth } from "@/components/search-aside-compact";
import { Field, SelectInput, TextInput } from "@/components/ui";
import { specTone } from "@/lib/spec-color";
import { BATTERY_FIELDS } from "@/lib/battery-fields";

type Category = { id: number; parentId: number | null; path: string };
type Option = { id: number; value: string };
type Definition = {
  id: number;
  code: string;
  label: string;
  unit: string | null;
  dataType: string;
  categoryId: number | null;
  options: Option[];
};
type Constraint = { definitionId: number; min: string; max: string; text: string; enumValue: string; boolValue: string };

function descendants(categories: Category[], rootId: number) {
  const result = [rootId];
  const queue = [rootId];
  const seen = new Set([rootId]);
  while (queue.length > 0) {
    const parent = queue.shift();
    for (const category of categories) {
      if (category.parentId === parent && !seen.has(category.id)) {
        seen.add(category.id);
        result.push(category.id);
        queue.push(category.id);
      }
    }
  }
  return result;
}

function RatingCard({ title, tone, children }: { title: string; tone: string; children: ReactNode }) {
  return (
    <div className={`flex h-full min-w-0 flex-col gap-2 rounded-lg border p-2 ${tone}`}>
      <p className="line-clamp-2 min-h-10 text-xs font-medium uppercase leading-5 tracking-wide" title={title}>
        {title}
      </p>
      <div className="mt-auto">{children}</div>
    </div>
  );
}

export function FinderCriteria({
  categories,
  definitions,
  packages,
  batteryPackages,
  batteryDefinitions,
  chemistries,
  initialTypeIds,
  initialPackages,
  initialChemistries,
  initialBatteryModels,
  initialBatteryCells,
  constraints,
  scope = "all",
}: {
  categories: Category[];
  definitions: Definition[];
  packages: string[];
  batteryPackages: string[];
  batteryDefinitions: Definition[];
  chemistries: string[];
  initialTypeIds: number[];
  initialPackages: string[];
  initialChemistries: string[];
  initialBatteryModels: boolean;
  initialBatteryCells: boolean;
  constraints: Constraint[];
  scope?: "all" | "components" | "batteries";
}) {
  const [selected, setSelected] = useState(initialTypeIds);
  const [batteryModelsOn, setBatteryModelsOn] = useState(initialBatteryModels);
  const [batteryCellsOn, setBatteryCellsOn] = useState(
    scope === "batteries"
      ? initialBatteryCells || (!initialBatteryModels && !initialBatteryCells)
      : initialBatteryCells,
  );
  const [pickedPackages, setPickedPackages] = useState(initialPackages);
  const [pickedChemistries, setPickedChemistries] = useState(initialChemistries);
  const allowed = useMemo(() => {
    const ids = new Set<number>();
    for (const id of selected) for (const descendant of descendants(categories, id)) ids.add(descendant);
    return ids;
  }, [categories, selected]);
  const visible = definitions.filter((definition) => definition.code !== "package" && selected.length > 0 && (definition.categoryId === null || allowed.has(definition.categoryId)));
  const groups = new Map<string, Definition[]>();
  for (const definition of visible) {
    const title = definition.categoryId === null ? "Shared by every type" : categories.find((category) => category.id === definition.categoryId)?.path || "Type";
    const bucket = groups.get(title) ?? [];
    bucket.push(definition);
    groups.set(title, bucket);
  }
  const batteriesOn = scope !== "components" && (batteryModelsOn || batteryCellsOn);
  const componentsOn = scope !== "batteries";
  const sidebarWidth = useSearchAsideSidebarWidth();
  const typeGrid = searchAsideGridCols(sidebarWidth, 3);
  const checkGrid = searchAsideGridCols(sidebarWidth, 2);
  const pkgGrid = searchAsideGridCols(sidebarWidth, 4);
  const ratingGrid = searchAsideGridCols(sidebarWidth, 3);
  const rangeGrid = searchAsideGridCols(sidebarWidth, 2);
  if (batteriesOn) groups.set("Batteries", [...BATTERY_FIELDS.filter((field) => field.code !== "chemistry" && field.code !== "form_factor"), ...batteryDefinitions]);

  function toggle(id: number) {
    setSelected((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
  }

  function togglePackage(name: string) {
    setPickedPackages((current) => current.some((item) => item.toLowerCase() === name.toLowerCase())
      ? current.filter((item) => item.toLowerCase() !== name.toLowerCase())
      : [...current, name]);
  }

  function toggleChemistry(name: string) {
    setPickedChemistries((current) => current.some((item) => item.toLowerCase() === name.toLowerCase())
      ? current.filter((item) => item.toLowerCase() !== name.toLowerCase())
      : [...current, name]);
  }

  return (
    <>
      {componentsOn ? (
      <details open className="group border-t border-line pt-3">
        <summary className="mb-2 flex cursor-pointer list-none items-center gap-2 text-sm font-medium [&::-webkit-details-marker]:hidden">
          <ChevronRight className="h-4 w-4 text-muted transition group-open:rotate-90" />
          Types
          <span className="ml-2 font-normal">{selected.length} selected</span>
        </summary>
        <div className={`grid max-h-48 gap-1 overflow-y-auto ${typeGrid}`}>
          {categories.map((category) => (
            <label key={category.id} className="flex min-w-0 items-start gap-2 text-sm">
              <input type="checkbox" className="mt-0.5 shrink-0" name="type" value={category.id} checked={selected.includes(category.id)} onChange={() => toggle(category.id)} />
              <span className="min-w-0 break-words">{category.path}</span>
            </label>
          ))}
        </div>
      </details>
      ) : null}
      {scope !== "components" ? (
      <details open className="group border-t border-line pt-3">
        <summary className="mb-2 flex cursor-pointer list-none items-center gap-2 text-sm font-medium [&::-webkit-details-marker]:hidden">
          <ChevronRight className="h-4 w-4 text-muted transition group-open:rotate-90" />
          Batteries
          <span className="ml-2 font-normal">{Number(batteryModelsOn) + Number(batteryCellsOn)} selected</span>
        </summary>
        <div className={`grid gap-1 ${checkGrid}`}>
          <label className="flex min-w-0 items-center gap-2 text-sm">
            <input type="checkbox" name="battery" value="models" checked={batteryModelsOn} onChange={() => setBatteryModelsOn((value) => !value)} />
            Battery models
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="battery" value="cells" checked={batteryCellsOn} onChange={() => setBatteryCellsOn((value) => !value)} />
            Battery cells
          </label>
        </div>
      </details>
      ) : null}
      {componentsOn ? (
      <details open className="group border-t border-line pt-3">
        <summary className="mb-2 flex cursor-pointer list-none items-center gap-2 text-sm font-medium [&::-webkit-details-marker]:hidden">
          <ChevronRight className="h-4 w-4 text-muted transition group-open:rotate-90" />
          Packages
          <span className="ml-2 font-normal">{packages.filter((name) => pickedPackages.some((item) => item.toLowerCase() === name.toLowerCase())).length} selected</span>
        </summary>
        <p className="mb-2 text-xs text-muted">Tick one or more footprints. A part matches if its package is one of them.</p>
        <div className={`grid max-h-40 gap-1 overflow-y-auto ${pkgGrid}`}>
          {packages.map((name) => (
            <label key={name} className="flex min-w-0 items-start gap-2 text-sm">
              <input
                type="checkbox"
                className="mt-0.5 shrink-0"
                name="pkg"
                value={name}
                checked={pickedPackages.some((item) => item.toLowerCase() === name.toLowerCase())}
                onChange={() => togglePackage(name)}
              />
              <span className="min-w-0 break-words">{name}</span>
            </label>
          ))}
        </div>
      </details>
      ) : null}
      {batteriesOn ? (
        <details open className="group border-t border-line pt-3">
          <summary className="mb-2 flex cursor-pointer list-none items-center gap-2 text-sm font-medium [&::-webkit-details-marker]:hidden">
            <ChevronRight className="h-4 w-4 text-muted transition group-open:rotate-90" />
            Form factors
            <span className="ml-2 font-normal">{batteryPackages.filter((name) => pickedPackages.some((item) => item.toLowerCase() === name.toLowerCase())).length} selected</span>
          </summary>
          <p className="mb-2 text-xs text-muted">Tick one or more cell formats. A battery matches when its form factor is one of them.</p>
          <div className={`grid max-h-40 gap-1 overflow-y-auto ${pkgGrid}`}>
            {batteryPackages.map((name) => (
              <label key={`cell-${name}`} className="flex min-w-0 items-start gap-2 text-sm">
                <input
                  type="checkbox"
                  className="mt-0.5 shrink-0"
                  name="pkg"
                  value={name}
                  checked={pickedPackages.some((item) => item.toLowerCase() === name.toLowerCase())}
                  onChange={() => togglePackage(name)}
                />
                <span className="min-w-0 break-words">{name}</span>
              </label>
            ))}
          </div>
        </details>
      ) : null}
      {batteriesOn ? (
        <details open className="group border-t border-line pt-3">
          <summary className="mb-2 flex cursor-pointer list-none items-center gap-2 text-sm font-medium [&::-webkit-details-marker]:hidden">
            <ChevronRight className="h-4 w-4 text-muted transition group-open:rotate-90" />
            Chemistries
            <span className="ml-2 font-normal">{pickedChemistries.length} selected</span>
          </summary>
          <p className="mb-2 text-xs text-muted">Tick one or more chemistries. A battery matches when its chemistry is one of them.</p>
          <div className={`grid max-h-40 gap-1 overflow-y-auto ${pkgGrid}`}>
            {chemistries.map((name) => (
              <label key={name} className="flex min-w-0 items-start gap-2 text-sm">
                <input
                  type="checkbox"
                  className="mt-0.5 shrink-0"
                  name="chem"
                  value={name}
                  checked={pickedChemistries.some((item) => item.toLowerCase() === name.toLowerCase())}
                  onChange={() => toggleChemistry(name)}
                />
                <span className="min-w-0 break-words">{name}</span>
              </label>
            ))}
          </div>
        </details>
      ) : null}
      <details open className="group border-t border-line pt-3">
        <summary className="mb-2 flex cursor-pointer list-none items-center gap-2 text-sm font-medium [&::-webkit-details-marker]:hidden">
          <ChevronRight className="h-4 w-4 text-muted transition group-open:rotate-90" />
          Rating limits
        </summary>
        {componentsOn && selected.length === 0 && !batteriesOn ? (
          <p className="text-sm text-muted">Tick a component type. Its ratings appear here, each with a minimum and a maximum. Leave a side blank when that end of the range does not matter.</p>
        ) : scope === "batteries" && !batteriesOn ? (
          <p className="text-sm text-muted">Tick battery models or cells above. Their ratings appear here.</p>
        ) : (
          [...groups.entries()].map(([title, fields]) => (
            <details key={title} open className="group mb-3 rounded-lg border border-line bg-panel">
              <summary className="flex cursor-pointer list-none items-center gap-2 px-3 py-2 text-sm font-medium [&::-webkit-details-marker]:hidden">
                <ChevronRight className="h-4 w-4 text-muted transition group-open:rotate-90" />
                {title}
                <span className="ml-2 text-xs font-normal text-muted">{fields.length}</span>
              </summary>
              <div className={`grid items-stretch gap-2 border-t border-line p-2 ${ratingGrid}`}>
                {fields.map((definition) => {
                  const constraint = constraints.find((item) => item.definitionId === definition.id);
                  const label = `${definition.label}${definition.unit ? ` (${definition.unit})` : ""}`;
                  const tone = specTone(definition).card;
                  if (definition.dataType === "number") {
                    return (
                      <RatingCard key={definition.id} title={label} tone={tone}>
                        <div className={`grid gap-2 ${rangeGrid}`}>
                          <Field label="Min">
                            <TextInput name={`min_${definition.id}`} defaultValue={constraint?.min ?? ""} inputMode="decimal" className="font-mono" placeholder="At least" />
                          </Field>
                          <Field label="Max">
                            <TextInput name={`max_${definition.id}`} defaultValue={constraint?.max ?? ""} inputMode="decimal" className="font-mono" placeholder="At most" />
                          </Field>
                        </div>
                      </RatingCard>
                    );
                  }
                  if (definition.dataType === "boolean") {
                    return (
                      <RatingCard key={definition.id} title={label} tone={tone}>
                        <SelectInput name={`bool_${definition.id}`} defaultValue={constraint?.boolValue ?? ""}>
                          <option value="">Any</option>
                          <option value="yes">Yes</option>
                          <option value="no">No</option>
                        </SelectInput>
                      </RatingCard>
                    );
                  }
                  if (definition.dataType === "enum") {
                    return (
                      <RatingCard key={definition.id} title={label} tone={tone}>
                        <SelectInput name={`enum_${definition.id}`} defaultValue={constraint?.enumValue ?? ""}>
                          <option value="">Any</option>
                          {definition.options.map((option) => (
                            <option key={option.id} value={option.value}>{option.value}</option>
                          ))}
                        </SelectInput>
                      </RatingCard>
                    );
                  }
                  return (
                    <RatingCard key={definition.id} title={label} tone={tone}>
                      <TextInput name={`text_${definition.id}`} defaultValue={constraint?.text ?? ""} placeholder="Contains…" />
                    </RatingCard>
                  );
                })}
              </div>
            </details>
          ))
        )}
      </details>
    </>
  );
}
