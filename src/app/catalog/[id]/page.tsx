import Link from "next/link";
import { notFound } from "next/navigation";
import { getDb } from "@/db/client";
import { Field, Notice, PageHeader, SelectInput, TextArea, TextInput } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { getComponent, listAttributeDefinitions, listCategories } from "@/server/catalog";
import { updateComponentAction } from "../actions";

export const dynamic = "force-dynamic";

export default async function ComponentPage({
  params,
  searchParams,
}: {
  params: { id: string };
  searchParams: Record<string, string | string[] | undefined>;
}) {
  const id = Number(params.id);
  if (!Number.isInteger(id)) notFound();
  const db = await getDb();
  const component = await getComponent(db, id);
  if (!component) notFound();
  const [categories, definitions] = await Promise.all([
    listCategories(db),
    listAttributeDefinitions(db, "component"),
  ]);
  const applicable = definitions.filter(
    (definition) => !definition.categoryId || definition.categoryId === component.categoryId,
  );
  const error = typeof searchParams.error === "string" ? searchParams.error : undefined;
  const notice = typeof searchParams.notice === "string" ? searchParams.notice : undefined;

  return (
    <div>
      <PageHeader
        title={component.name}
        lede={component.manufacturerPartNumber ? `${component.manufacturer} ${component.manufacturerPartNumber}` : component.manufacturer || "Unspecified manufacturer"}
        actions={<Link href="/catalog" className="text-sm text-accent underline">Back to catalog</Link>}
      />
      <Notice notice={notice} error={error} />
      <form action={updateComponentAction} className="grid max-w-3xl gap-4">
        <input type="hidden" name="id" value={component.id} />
        <input type="hidden" name="version" value={component.version} />
        <section className="grid gap-3 border border-line bg-panel p-4">
          <Field label="Name"><TextInput name="name" defaultValue={component.name} required /></Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Manufacturer"><TextInput name="manufacturer" defaultValue={component.manufacturer} /></Field>
            <Field label="Manufacturer part number"><TextInput name="manufacturerPartNumber" defaultValue={component.manufacturerPartNumber} className="font-mono" /></Field>
          </div>
          <Field label="Category">
            <SelectInput name="categoryId" defaultValue={component.categoryId ? String(component.categoryId) : ""}>
              <option value="">None</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>{category.name}</option>
              ))}
            </SelectInput>
          </Field>
          <Field label="Description"><TextArea name="description" rows={3} defaultValue={component.description} /></Field>
          <Field label="Datasheet URL"><TextInput name="datasheetUrl" defaultValue={component.datasheetUrl ?? ""} /></Field>
          <Field label="Lifecycle">
            <SelectInput name="lifecycle" defaultValue={component.lifecycle}>
              <option value="active">Active</option>
              <option value="archived">Archived</option>
            </SelectInput>
          </Field>
          <p className="text-xs text-muted">Archived models stay available to existing stock, tests, and bills of materials. They drop out of the default catalog list.</p>
        </section>
        <section className="border border-line bg-panel p-4">
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted">Specifications</h2>
          {applicable.length === 0 ? (
            <p className="text-sm text-muted">No specifications are defined yet. <Link className="text-accent underline" href="/catalog/attributes">Add one</Link>.</p>
          ) : (
            <div className="grid gap-3">
              <p className="text-xs text-muted">Leave a field blank to clear that specification. Recorded values are replaced only when you save this form.</p>
              {applicable.map((definition) => {
                const current = component.values.find((value) => value.definitionId === definition.id);
                const currentText =
                  definition.dataType === "number"
                    ? current?.valueNumber ?? ""
                    : definition.dataType === "boolean"
                      ? current?.valueBoolean === true
                        ? "true"
                        : current?.valueBoolean === false
                          ? "false"
                          : ""
                      : current?.valueText ?? "";
                return (
                  <Field key={definition.id} label={`${definition.label}${definition.unit ? ` (${definition.unit})` : ""}`}>
                    {definition.dataType === "enum" ? (
                      <SelectInput name={`attr_${definition.id}`} defaultValue={currentText}>
                        <option value="">Not set</option>
                        {definition.options.map((option) => (
                          <option key={option.id} value={option.value}>{option.value}</option>
                        ))}
                      </SelectInput>
                    ) : definition.dataType === "boolean" ? (
                      <SelectInput name={`attr_${definition.id}`} defaultValue={currentText}>
                        <option value="">Not set</option>
                        <option value="true">Yes</option>
                        <option value="false">No</option>
                      </SelectInput>
                    ) : (
                      <TextInput name={`attr_${definition.id}`} defaultValue={currentText} inputMode={definition.dataType === "number" ? "decimal" : "text"} className="font-mono" />
                    )}
                  </Field>
                );
              })}
            </div>
          )}
        </section>
        <SubmitButton>Save component</SubmitButton>
      </form>
    </div>
  );
}
