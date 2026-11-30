import type { ReactNode } from "react";
import { getDb } from "@/db/client";
import { ActionPanel } from "@/components/overlays";
import { SpecIdentityFields, SpecTypeFields } from "@/components/spec-fields";
import { DataTable, Disclosure, EmptyState, Field, PageHeader, SelectInput, TextArea, TextInput } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { createAttributeAction, createCategoryAction, updateAttributeAction } from "../actions";
import { categoryPath, listAttributeDefinitions, listCategories } from "@/server/catalog";

export const dynamic = "force-dynamic";

export default async function AttributesPage({
  searchParams,
}: {
  searchParams: Record<string, string | string[] | undefined>;
}) {
  const db = await getDb();
  const [definitions, categories] = await Promise.all([listAttributeDefinitions(db), listCategories(db)]);
  void searchParams;

  function branch(parentId: number | null, depth: number): ReactNode {
    const nodes = categories.filter((category) => (category.parentId ?? null) === parentId);
    if (nodes.length === 0) return null;
    return (
      <ul className={depth ? "ml-4 border-l border-line pl-3" : "grid gap-1"}>
        {nodes.map((category) => (
          <li key={category.id} className="py-0.5 text-sm">
            {category.name}
            {branch(category.id, depth + 1)}
          </li>
        ))}
      </ul>
    );
  }

  return (
    <div className="grid gap-5">
      <PageHeader
        title="Specifications"
        lede="Reusable attributes for component models and battery models. Values stay in typed columns so they can be filtered."
        crumbs={[{ href: "/catalog", label: "Catalog" }, { label: "Specifications" }]}
        actions={
          <>
            <ActionPanel label="Add specification" title="New specification">
              <form action={createAttributeAction} className="grid gap-3">
                <SpecIdentityFields />
                <SpecTypeFields />
                <Field label="Limit to category">
                  <SelectInput name="categoryId" defaultValue="">
                    <option value="">Any category</option>
                    {categories.map((category) => (
                      <option key={category.id} value={category.id}>{categoryPath(categories, category.id)}</option>
                    ))}
                  </SelectInput>
                </Field>
                <Field label="Subject">
                  <SelectInput name="subject" defaultValue="component">
                    <option value="component">Component</option>
                    <option value="battery_model">Battery model</option>
                  </SelectInput>
                </Field>
                <SubmitButton>Save specification</SubmitButton>
              </form>
            </ActionPanel>
            <ActionPanel label="Add category" title="New category" tone="quiet">
              <form action={createCategoryAction} className="grid gap-3">
                <input type="hidden" name="returnTo" value="/catalog/attributes" />
                <Field label="Name" required><TextInput name="name" required /></Field>
                <Field label="Parent category">
                  <SelectInput name="parentId" defaultValue="">
                    <option value="">Top-level category</option>
                    {categories.map((category) => (
                      <option key={category.id} value={category.id}>{categoryPath(categories, category.id)}</option>
                    ))}
                  </SelectInput>
                </Field>
                <Field label="Description"><TextArea name="description" rows={3} /></Field>
                <SubmitButton>Save category</SubmitButton>
              </form>
            </ActionPanel>
          </>
        }
      />
      <section>
        <h2 className="mb-2 text-sm font-semibold">Categories</h2>
        {categories.length === 0 ? <EmptyState>No categories yet.</EmptyState> : branch(null, 0)}
      </section>
      {definitions.length === 0 ? <EmptyState>No specifications yet.</EmptyState> : (
        <DataTable>
          <thead className="bg-paper text-left text-xs text-muted">
            <tr>
              <th className="px-3 py-2">Code</th>
              <th className="px-3 py-2">Label</th>
              <th className="px-3 py-2">Type</th>
              <th className="px-3 py-2">Applies to</th>
              <th className="px-3 py-2">Options / unit</th>
            </tr>
          </thead>
          <tbody>
            {definitions.map((definition) => (
              <tr key={definition.id} className="border-t border-line align-top">
                <td className="px-3 py-2 font-mono text-xs">{definition.code}</td>
                <td className="px-3 py-2">
                  {definition.label}
                  <Disclosure title="Edit">
                    <form action={updateAttributeAction} className="grid gap-2 py-2">
                      <input type="hidden" name="id" value={definition.id} />
                      <Field label="Label" required><TextInput name="label" defaultValue={definition.label} required /></Field>
                      <Field label="Unit"><TextInput name="unit" defaultValue={definition.unit ?? ""} /></Field>
                      <Field label="Category">
                        <SelectInput name="categoryId" defaultValue={definition.categoryId ? String(definition.categoryId) : ""}>
                          <option value="">Any category</option>
                          {categories.map((category) => (
                            <option key={category.id} value={category.id}>{categoryPath(categories, category.id)}</option>
                          ))}
                        </SelectInput>
                      </Field>
                      {definition.dataType === "enum" ? (
                        <Field label="Options"><TextInput name="options" defaultValue={definition.options.map((option) => option.value).join(", ")} /></Field>
                      ) : null}
                      <SubmitButton tone="quiet">Save changes</SubmitButton>
                    </form>
                  </Disclosure>
                </td>
                <td className="px-3 py-2">{definition.dataType}</td>
                <td className="px-3 py-2">{definition.subject === "battery_model" ? "Battery model" : "Component"}</td>
                <td className="px-3 py-2 font-mono text-xs">
                  {definition.dataType === "enum" ? definition.options.map((option) => option.value).join(", ") : definition.unit || "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </DataTable>
      )}
    </div>
  );
}
