import Link from "next/link";
import { CategorySpecificationFields } from "@/components/category-specifications";
import { notFound } from "next/navigation";
import { getDb } from "@/db/client";
import { Field, Notice, PageHeader, SelectInput, TextArea, TextInput, levelClass } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { categoryPath, getComponent, listAttributeDefinitions, listCategories } from "@/server/catalog";
import { listStockForComponent } from "@/server/inventory";
import { specTone } from "@/lib/spec-color";
import { specPlacement } from "@/lib/spec-groups";
import { Expandable } from "@/components/expandable";
import { deleteComponentAction, updateComponentAction } from "../actions";
import { listPackageProfiles } from "@/server/packages";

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
  const [categories, definitions, stockInfo, packages] = await Promise.all([
    listCategories(db),
    listAttributeDefinitions(db, "component"),
    listStockForComponent(db, id),
    listPackageProfiles(db, "component"),
  ]);
  const error = typeof searchParams.error === "string" ? searchParams.error : undefined;
  const notice = typeof searchParams.notice === "string" ? searchParams.notice : undefined;

  return (
    <div className="grid max-w-5xl gap-5">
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

      <section className="border border-line bg-panel p-4">
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted">Specifications</h2>
        {component.description ? <p className="mb-3 whitespace-pre-wrap text-sm">{component.description}</p> : null}
        {component.notes ? <p className="mb-3 whitespace-pre-wrap text-sm text-muted">{component.notes}</p> : null}
        {component.values.length === 0 ? <p className="text-sm text-muted">No specifications recorded yet.</p> : (
          <ul className="grid gap-2 sm:grid-cols-2">
            {component.values
              .map((value) => {
                const text = value.dataType === "number"
                  ? [value.valueNumber, value.unit].filter(Boolean).join(" ")
                  : value.dataType === "boolean"
                    ? value.valueBoolean === true ? "Yes" : value.valueBoolean === false ? "No" : ""
                    : value.valueText ?? "";
                return { ...value, text, place: specPlacement(value) };
              })
              .filter((value) => value.text)
              .sort((a, b) => a.place.sort - b.place.sort || a.label.localeCompare(b.label))
              .map((value) => (
                <li key={value.id} className={`px-3 py-2 text-sm ${specTone(value).chip}`}>
                  <span className="block text-xs uppercase tracking-wide opacity-70">{value.label}</span>
                  <span className="font-mono">{value.text}</span>
                </li>
              ))}
          </ul>
        )}
      </section>

      <Expandable initiallyOpen={Boolean(error)} closedLabel="Edit" openLabel="Close editor" summary={<span className="text-sm font-medium">Edit this part</span>}>
      <form action={updateComponentAction} className="grid gap-4">
        <input type="hidden" name="id" value={component.id} />
        <input type="hidden" name="version" value={component.version} />
        <section className="grid gap-3 border border-line bg-panel p-4">
          <Field label="Name"><TextInput name="name" defaultValue={component.name} required /></Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Manufacturer"><TextInput name="manufacturer" defaultValue={component.manufacturer} /></Field>
            <Field label="Manufacturer part number"><TextInput name="manufacturerPartNumber" defaultValue={component.manufacturerPartNumber} className="font-mono" /></Field>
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
            initialCategoryId={component.categoryId ? String(component.categoryId) : ""}
            initialValues={Object.fromEntries(
              component.values.map((value) => [
                value.definitionId,
                value.valueNumber ?? value.valueText ?? (value.valueBoolean === true ? "true" : value.valueBoolean === false ? "false" : ""),
              ]),
            )}
            packages={packages.map((profile) => ({
              name: profile.name,
              dimensions: profile.dimensions,
              notes: profile.notes,
              images: profile.images.map((image) => ({ url: image.url, caption: image.caption })),
            }))}
          />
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
        <div>
          <SubmitButton>Save component</SubmitButton>
        </div>
      </form>

      <form action={deleteComponentAction} className="flex flex-wrap items-center justify-between gap-3 border border-danger/30 bg-white p-4">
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
      </Expandable>
    </div>
  );
}
