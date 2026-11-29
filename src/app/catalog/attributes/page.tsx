import Link from "next/link";
import { getDb } from "@/db/client";
import { DataTable, Field, Notice, PageHeader, SelectInput, TextArea, TextInput } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { createAttributeAction, createCategoryAction } from "../actions";
import { categoryPath, listAttributeDefinitions, listCategories } from "@/server/catalog";

export const dynamic = "force-dynamic";

export default async function AttributesPage({
  searchParams,
}: {
  searchParams: Record<string, string | string[] | undefined>;
}) {
  const db = await getDb();
  const [definitions, categories] = await Promise.all([listAttributeDefinitions(db), listCategories(db)]);
  const notice = typeof searchParams.notice === "string" ? searchParams.notice : undefined;
  const error = typeof searchParams.error === "string" ? searchParams.error : undefined;
  return (
    <div className="grid gap-5">
      <PageHeader
        title="Specifications"
        lede="Reusable attributes for component models and battery models. Values stay in typed columns so they can be filtered."
        actions={<Link href="/catalog" className="text-sm text-accent underline">Back to catalog</Link>}
      />
      <Notice notice={notice} error={error} />
      <DataTable>
        <thead className="bg-paper text-left text-xs uppercase tracking-wide text-muted">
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
            <tr key={definition.id} className="border-t border-line">
              <td className="px-3 py-2 font-mono text-xs">{definition.code}</td>
              <td className="px-3 py-2">{definition.label}</td>
              <td className="px-3 py-2">{definition.dataType}</td>
              <td className="px-3 py-2">{definition.subject === "battery_model" ? "Battery model" : "Component"}</td>
              <td className="px-3 py-2 font-mono text-xs">
                {definition.dataType === "enum" ? definition.options.map((option) => option.value).join(", ") : definition.unit || "—"}
              </td>
            </tr>
          ))}
        </tbody>
      </DataTable>
      <div className="grid gap-4 lg:grid-cols-2">
        <form action={createAttributeAction} className="grid gap-3 border border-line bg-panel p-4">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">New specification</h2>
          <Field label="Code"><TextInput name="code" required placeholder="voltage_rating" className="font-mono" /></Field>
          <Field label="Label"><TextInput name="label" required /></Field>
          <Field label="Data type">
            <SelectInput name="dataType" defaultValue="number">
              <option value="number">Number</option>
              <option value="text">Text</option>
              <option value="boolean">Yes / no</option>
              <option value="enum">List of options</option>
            </SelectInput>
          </Field>
          <Field label="Unit"><TextInput name="unit" placeholder="V, Ω, µF" /></Field>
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
          <Field label="Options">
            <TextInput name="options" placeholder="Comma-separated, required for lists" />
          </Field>
          <SubmitButton>Save specification</SubmitButton>
        </form>
        <form action={createCategoryAction} className="grid h-fit gap-3 border border-line bg-panel p-4">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">New category</h2>
          <input type="hidden" name="returnTo" value="/catalog/attributes" />
          <Field label="Name"><TextInput name="name" required /></Field>
          <Field label="Parent category (optional)">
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
      </div>
    </div>
  );
}
