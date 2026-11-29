import Link from "next/link";
import { getDb } from "@/db/client";
import { Field, Notice, PageHeader, TextArea, TextInput } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { CategorySpecificationFields } from "@/components/category-specifications";
import { createComponentAction } from "../actions";
import { categoryPath, listAttributeDefinitions, listCategories } from "@/server/catalog";
import { listPackageProfiles } from "@/server/packages";

export const dynamic = "force-dynamic";

export default async function NewComponentPage({
  searchParams,
}: {
  searchParams: Record<string, string | string[] | undefined>;
}) {
  const error = searchParams.error;
  const db = await getDb();
  const [categories, definitions, packages] = await Promise.all([
    listCategories(db),
    listAttributeDefinitions(db, "component"),
    listPackageProfiles(db, "component"),
  ]);
  return (
    <div>
      <PageHeader title="Add component" lede="This creates a component model. Add stock afterwards from Inventory." />
      <Notice error={typeof error === "string" ? error : undefined} />
      <form action={createComponentAction} className="grid max-w-4xl gap-3 border border-line bg-panel p-4">
        <Field label="Name">
          <TextInput name="name" required />
        </Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Manufacturer">
            <TextInput name="manufacturer" />
          </Field>
          <Field label="Manufacturer part number">
            <TextInput name="manufacturerPartNumber" className="font-mono" />
          </Field>
        </div>
        <CategorySpecificationFields
          categories={categories.map((category) => ({
            id: category.id,
            parentId: category.parentId,
            name: category.name,
            path: categoryPath(categories, category.id),
          }))}
          definitions={definitions.map((definition) => ({
            id: definition.id,
            code: definition.code,
            label: definition.label,
            unit: definition.unit,
            dataType: definition.dataType,
            categoryId: definition.categoryId,
            options: definition.options.map((option) => ({ id: option.id, value: option.value })),
          }))}
          packages={packages.map((profile) => ({
            name: profile.name,
            dimensions: profile.dimensions,
            notes: profile.notes,
            images: profile.images.map((image) => ({ url: image.url, caption: image.caption })),
          }))}
        />
        <Field label="Description">
          <TextArea name="description" rows={3} />
        </Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Datasheet URL">
            <TextInput name="datasheetUrl" type="url" placeholder="https://" />
          </Field>
          <Field label="Image URL">
            <TextInput name="imageUrl" type="url" placeholder="https://" />
          </Field>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Supplier">
            <TextInput name="supplierName" placeholder="Mouser, LCSC, AliExpress..." />
          </Field>
          <Field label="Supplier part number">
            <TextInput name="supplierPartNumber" className="font-mono" />
          </Field>
          <Field label="Supplier URL">
            <TextInput name="supplierUrl" type="url" placeholder="https://" />
          </Field>
        </div>
        <Field label="Notes">
          <TextArea name="notes" rows={2} />
        </Field>
        <input type="hidden" name="lifecycle" value="active" />
        <div className="flex gap-3">
          <SubmitButton>Save component</SubmitButton>
          <Link href="/catalog" className="px-3 py-1.5 text-sm text-muted">Cancel</Link>
        </div>
      </form>
    </div>
  );
}
