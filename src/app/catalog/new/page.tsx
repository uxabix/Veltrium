import Link from "next/link";
import { getDb } from "@/db/client";
import { Field, Notice, PageHeader, SelectInput, TextArea, TextInput } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { createComponentAction } from "../actions";
import { listCategories } from "@/server/catalog";

export const dynamic = "force-dynamic";

export default async function NewComponentPage({
  searchParams,
}: {
  searchParams: Record<string, string | string[] | undefined>;
}) {
  const error = searchParams.error;
  const categories = await listCategories(await getDb());
  return (
    <div>
      <PageHeader title="Add component" lede="This creates a component model. Add stock afterwards from Inventory." />
      <Notice error={typeof error === "string" ? error : undefined} />
      <form action={createComponentAction} className="grid max-w-2xl gap-3 border border-line bg-panel p-4">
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
        <Field label="Category">
          <SelectInput name="categoryId" defaultValue="">
            <option value="">None</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>{category.name}</option>
            ))}
          </SelectInput>
        </Field>
        <Field label="Description">
          <TextArea name="description" rows={3} />
        </Field>
        <Field label="Datasheet URL">
          <TextInput name="datasheetUrl" type="url" placeholder="https://" />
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
