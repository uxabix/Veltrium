"use client";

import { useMemo, useState } from "react";
import { Field, SelectInput, TextInput } from "@/components/ui";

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

function SpecInput({ definition, value }: { definition: Definition; value: string }) {
  const label = `${definition.label}${definition.unit ? ` (${definition.unit})` : ""}`;
  if (definition.dataType === "enum") {
    return (
      <Field label={label}>
        <SelectInput name={`attr_${definition.id}`} defaultValue={value}>
          <option value="">Not set</option>
          {definition.options.map((option) => (
            <option key={option.id} value={option.value}>{option.value}</option>
          ))}
        </SelectInput>
      </Field>
    );
  }
  if (definition.dataType === "boolean") {
    return (
      <Field label={label}>
        <SelectInput name={`attr_${definition.id}`} defaultValue={value}>
          <option value="">Not set</option>
          <option value="true">Yes</option>
          <option value="false">No</option>
        </SelectInput>
      </Field>
    );
  }
  return (
    <Field label={label}>
      <TextInput
        name={`attr_${definition.id}`}
        defaultValue={value}
        inputMode={definition.dataType === "number" ? "decimal" : "text"}
        className="font-mono"
      />
    </Field>
  );
}

function SpecGroup({
  title,
  description,
  definitions,
  values,
  initiallyOpen,
}: {
  title: string;
  description: string;
  definitions: Definition[];
  values: Record<number, string>;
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
          <SpecInput key={definition.id} definition={definition} value={values[definition.id] ?? ""} />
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
}: {
  categories: Category[];
  definitions: Definition[];
  initialCategoryId?: string;
  initialValues?: Record<number, string>;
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
          {keySpecs.length === 0 ? (
            <p className="text-sm text-muted">This category has no type-specific specifications yet.</p>
          ) : (
            <SpecGroup
              key={`${categoryId}-key`}
              title="Key specifications"
              description="The values that identify this component type."
              definitions={keySpecs}
              values={initialValues}
              initiallyOpen
            />
          )}
          <SpecGroup
            key={`${categoryId}-general`}
            title="General"
            description="Package, temperature, and compliance. Leave this closed unless you need it."
            definitions={generalSpecs}
            values={initialValues}
            initiallyOpen={false}
          />
        </div>
      ) : (
        <p className="text-sm text-muted">Choose a category to enter the specifications for that type.</p>
      )}
    </div>
  );
}
