"use client";

import { useMemo, useState } from "react";
import { Field, SelectInput, TextInput } from "@/components/ui";
import { PackageSuggest, type PackageChoice } from "@/components/package-suggest";
import { specTone } from "@/lib/spec-color";
import { specPlacement } from "@/lib/spec-groups";

type Category = { id: number; parentId: number | null; name: string; path: string };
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

const hiddenCodes = new Set(["qty_in_use"]);

function ancestorIds(categories: Category[], leafId: number) {
  const byId = new Map(categories.map((category) => [category.id, category]));
  const ids: number[] = [];
  const seen = new Set<number>();
  let current = byId.get(leafId);
  while (current && !seen.has(current.id)) {
    seen.add(current.id);
    ids.push(current.id);
    current = current.parentId ? byId.get(current.parentId) : undefined;
  }
  return ids;
}

function SpecInput({
  definition,
  value,
  packages,
}: {
  definition: Definition;
  value: string;
  packages: PackageChoice[];
}) {
  const label = `${definition.label}${definition.unit ? ` (${definition.unit})` : ""}`;
  const tone = specTone(definition);
  const control =
    definition.code === "package" ? (
      <PackageSuggest name={`attr_${definition.id}`} defaultValue={value} packages={packages} label={label} />
    ) : definition.dataType === "enum" ? (
      <SelectInput name={`attr_${definition.id}`} defaultValue={value}>
        <option value="">Not set</option>
        {definition.options.map((option) => (
          <option key={option.id} value={option.value}>{option.value}</option>
        ))}
      </SelectInput>
    ) : definition.dataType === "boolean" ? (
      <SelectInput name={`attr_${definition.id}`} defaultValue={value}>
        <option value="">Not set</option>
        <option value="true">Yes</option>
        <option value="false">No</option>
      </SelectInput>
    ) : (
      <TextInput
        name={`attr_${definition.id}`}
        defaultValue={value}
        inputMode={definition.dataType === "number" ? "decimal" : "text"}
        suffix={definition.dataType === "number" ? definition.unit ?? undefined : undefined}
        className="font-mono"
      />
    );
  return (
    <div className={`rounded-sm px-2 py-1.5 ${tone.field}`}>
      <Field label={label}>{control}</Field>
    </div>
  );
}

function SpecGroup({
  title,
  description,
  definitions,
  values,
  packages,
  initiallyOpen,
}: {
  title: string;
  description: string;
  definitions: Definition[];
  values: Record<number, string>;
  packages: PackageChoice[];
  initiallyOpen: boolean;
}) {
  const [expanded, setExpanded] = useState(initiallyOpen);
  if (definitions.length === 0) return null;
  return (
    <details open={expanded} onToggle={(event) => setExpanded(event.currentTarget.open)} className="border border-line bg-white">
      <summary className="cursor-pointer list-none px-3 py-2 text-sm font-medium">
        <span>{title}</span>
        <span className="ml-2 text-xs font-normal text-muted">{definitions.length}</span>
        <span className="mt-0.5 block text-xs font-normal text-muted">{description}</span>
      </summary>
      <div className="grid gap-3 border-t border-line p-3 sm:grid-cols-2 xl:grid-cols-3">
        {definitions.map((definition) => (
          <SpecInput key={definition.id} definition={definition} value={values[definition.id] ?? ""} packages={packages} />
        ))}
      </div>
    </details>
  );
}

export function CategorySpecificationFields({
  categories,
  definitions,
  initialCategoryId = "",
  initialValues = {},
  packages = [],
}: {
  categories: Category[];
  definitions: Definition[];
  initialCategoryId?: string;
  initialValues?: Record<number, string>;
  packages?: PackageChoice[];
}) {
  const [categoryId, setCategoryId] = useState(initialCategoryId);
  const applicable = useMemo(() => {
    const selected = Number(categoryId);
    if (!selected) return [];
    const ancestors = new Set(ancestorIds(categories, selected));
    return definitions.filter(
      (definition) =>
        !hiddenCodes.has(definition.code) &&
        (!definition.categoryId || ancestors.has(definition.categoryId)),
    );
  }, [categories, categoryId, definitions]);
  const keySpecs = applicable.filter((definition) => definition.categoryId !== null);
  const generalSpecs = applicable.filter((definition) => definition.categoryId === null);
  const grouped = new Map<string, { importance: "primary" | "secondary"; sort: number; definitions: Definition[] }>();
  for (const definition of keySpecs) {
    const place = specPlacement(definition);
    const current = grouped.get(place.group) ?? { importance: place.importance, sort: place.sort, definitions: [] };
    if (place.importance === "primary") current.importance = "primary";
    current.sort = Math.min(current.sort, place.sort);
    current.definitions.push(definition);
    grouped.set(place.group, current);
  }
  const groups = [...grouped.entries()].sort((left, right) => {
    if (left[1].importance !== right[1].importance) return left[1].importance === "primary" ? -1 : 1;
    return left[1].sort - right[1].sort || left[0].localeCompare(right[0]);
  });

  return (
    <div className="grid gap-3">
      <Field label="Category">
        <SelectInput name="categoryId" value={categoryId} onChange={(event) => setCategoryId(event.target.value)}>
          <option value="">Choose a component type</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>{category.path}</option>
          ))}
        </SelectInput>
      </Field>
      {categoryId ? (
        <div className="grid gap-2">
          {groups.length === 0 ? (
            <p className="text-sm text-muted">This category has no type-specific specifications yet.</p>
          ) : (
            groups.map(([title, group]) => (
              <SpecGroup
                key={`${categoryId}-${title}`}
                title={title}
                description={
                  group.importance === "primary"
                    ? "Main ratings for choosing this part."
                    : "Secondary details. Open this group only when you need them."
                }
                definitions={group.definitions}
                values={initialValues}
                packages={packages}
                initiallyOpen={group.importance === "primary"}
              />
            ))
          )}
          <SpecGroup
            key={`${categoryId}-general`}
            title="General"
            description="Package, temperature, and compliance. Leave this closed unless you need it."
            definitions={generalSpecs}
            values={initialValues}
            packages={packages}
            initiallyOpen={false}
          />
        </div>
      ) : (
        <p className="text-sm text-muted">Choose a category to enter the specifications for that type.</p>
      )}
    </div>
  );
}
