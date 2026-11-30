import { getDb } from "@/db/client";
import { ActionPanel } from "@/components/overlays";
import { SpecBrowser } from "@/components/spec-browser";
import { SpecIdentityFields, SpecTypeFields } from "@/components/spec-fields";
import { Field, PageHeader, SelectInput, TextArea, TextInput } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { createAttributeAction, createCategoryAction } from "../actions";
import { categoryPath, listAttributeDefinitions, listCategories } from "@/server/catalog";

export const dynamic = "force-dynamic";

export default async function AttributesPage() {
  const db = await getDb();
  const [definitions, categories] = await Promise.all([listAttributeDefinitions(db), listCategories(db)]);
  const categoryRecords = categories.map((category) => ({
    id: category.id,
    parentId: category.parentId,
    name: category.name,
    description: category.description,
    path: categoryPath(categories, category.id),
  }));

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
                    {categoryRecords.map((category) => (
                      <option key={category.id} value={category.id}>{category.path}</option>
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
                    {categoryRecords.map((category) => (
                      <option key={category.id} value={category.id}>{category.path}</option>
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
      <SpecBrowser
        definitions={definitions.map((definition) => ({
          id: definition.id,
          code: definition.code,
          label: definition.label,
          dataType: definition.dataType,
          unit: definition.unit,
          categoryId: definition.categoryId,
          subject: definition.subject,
          options: definition.options.map((option) => option.value).join(", "),
        }))}
        categories={categoryRecords}
      />
    </div>
  );
}
