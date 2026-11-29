import Link from "next/link";
import { notFound } from "next/navigation";
import { getDb } from "@/db/client";
import { Field, Notice, PageHeader, SelectInput, TextArea, TextInput, levelClass } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { categoryPath, getComponent, listAttributeDefinitions, listCategories } from "@/server/catalog";
import { listStockForComponent } from "@/server/inventory";
import { deleteComponentAction, updateComponentAction } from "../actions";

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
  const [categories, definitions, stockInfo] = await Promise.all([
    listCategories(db),
    listAttributeDefinitions(db, "component"),
    listStockForComponent(db, id),
  ]);
  const categorySet = new Set(component.ancestorCategoryIds);
  const applicable = definitions.filter(
    (definition) => !definition.categoryId || categorySet.has(definition.categoryId),
  );
  const error = typeof searchParams.error === "string" ? searchParams.error : undefined;
  const notice = typeof searchParams.notice === "string" ? searchParams.notice : undefined;

  return (
    <div className="grid max-w-3xl gap-5">
      <PageHeader
        title={component.name}
        lede={component.manufacturerPartNumber ? `${component.manufacturer} ${component.manufacturerPartNumber}` : component.manufacturer || "Unspecified manufacturer"}
        actions={<Link href="/catalog" className="text-sm text-accent underline">Back to catalog</Link>}
      />
      <Notice notice={notice} error={error} />

      {(component.imageUrl || component.datasheetUrl || component.supplierUrl) ? (
        <div className="flex flex-wrap items-center gap-4 border border-line bg-panel p-4">
          {component.imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={component.imageUrl}
              alt={component.name}
              className="h-24 w-24 border border-line bg-white object-contain p-1"
            />
          ) : null}
          <div className="flex flex-wrap gap-3 text-sm">
            {component.datasheetUrl ? (
              <a href={component.datasheetUrl} target="_blank" rel="noreferrer" className="text-accent underline">
                Open datasheet
              </a>
            ) : null}
            {component.supplierUrl ? (
              <a href={component.supplierUrl} target="_blank" rel="noreferrer" className="text-accent underline">
                Supplier page{component.supplierName ? ` (${component.supplierName})` : ""}
              </a>
            ) : null}
          </div>
        </div>
      ) : null}

      <section className="border border-line bg-panel p-4">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">
            Stock &amp; locations (Total: {stockInfo.total} {stockInfo.unit})
          </h2>
          <Link
            href={`/inventory?q=${encodeURIComponent(component.manufacturerPartNumber || component.name)}`}
            className="text-xs text-accent underline"
          >
            Manage in Inventory
          </Link>
        </div>
        {stockInfo.lots.length === 0 ? (
          <p className="text-xs text-muted">No stock lots recorded yet.</p>
        ) : (
          <ul className="divide-y divide-line text-sm">
            {stockInfo.lots.map((lot) => (
              <li key={lot.id} className="flex items-center justify-between py-1.5">
                <span>{lot.locationPath}</span>
                <span className={`font-mono ${levelClass(lot.stockLevel)}`}>
                  {lot.quantity} {lot.unit}
                  {lot.stockLevel !== "ok" ? ` (${lot.stockLevel.toUpperCase()})` : ""}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <form action={updateComponentAction} className="grid gap-4">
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
                <option key={category.id} value={category.id}>{categoryPath(categories, category.id)}</option>
              ))}
            </SelectInput>
          </Field>
          <Field label="Description"><TextArea name="description" rows={3} defaultValue={component.description} /></Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Datasheet URL"><TextInput name="datasheetUrl" type="url" defaultValue={component.datasheetUrl ?? ""} placeholder="https://" /></Field>
            <Field label="Image URL"><TextInput name="imageUrl" type="url" defaultValue={component.imageUrl ?? ""} placeholder="https://" /></Field>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Supplier"><TextInput name="supplierName" defaultValue={component.supplierName} /></Field>
            <Field label="Supplier part number"><TextInput name="supplierPartNumber" defaultValue={component.supplierPartNumber} className="font-mono" /></Field>
            <Field label="Supplier URL"><TextInput name="supplierUrl" type="url" defaultValue={component.supplierUrl ?? ""} placeholder="https://" /></Field>
          </div>
          <Field label="Notes"><TextArea name="notes" rows={2} defaultValue={component.notes} /></Field>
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
            <div className="grid gap-3 sm:grid-cols-2">
              <p className="sm:col-span-2 text-xs text-muted">Leave a field blank to clear that specification. Recorded values are replaced only when you save this form.</p>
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
        <div>
          <SubmitButton>Save component</SubmitButton>
        </div>
      </form>

      <form action={deleteComponentAction} className="flex flex-wrap items-center justify-between gap-3 border border-danger/30 bg-panel p-4">
        <input type="hidden" name="id" value={component.id} />
        <div>
          <p className="text-sm font-medium text-danger">Delete component</p>
          <p className="text-xs text-muted">Only models not referenced by stock, physical items, or a BOM can be deleted.</p>
        </div>
        <div className="flex items-center gap-3">
          <label className="flex items-center gap-1.5 text-xs">
            <input type="checkbox" name="confirm" value="yes" />
            Confirm
          </label>
          <SubmitButton tone="danger">Delete</SubmitButton>
        </div>
      </form>
    </div>
  );
}
