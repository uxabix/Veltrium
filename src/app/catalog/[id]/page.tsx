import Link from "next/link";
import { CategorySpecificationFields } from "@/components/category-specifications";
import { notFound } from "next/navigation";
import { CopyButton } from "@/components/copy-button";
import { Expandable } from "@/components/expandable";
import { ActionPanel, ConfirmButton } from "@/components/overlays";
import { MovementForm } from "@/components/movement-form";
import { Thumb } from "@/components/thumb";
import { AccentField, ExternalLink, Field, Notice, PageHeader, Pager, SelectInput, StatusBadge, TextArea, TextInput, levelClass } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { getDb } from "@/db/client";
import { backCrumb, mergeSearchHref, readPage, slicePage } from "@/lib/paging";
import { specTone } from "@/lib/spec-color";
import { specPlacement } from "@/lib/spec-groups";
import { categoryPath, getComponent, listAttributeDefinitions, listCategories } from "@/server/catalog";
import { listLocations, listStockForComponent, locationPath } from "@/server/inventory";
import { PackageRefLink } from "@/components/package-ref-link";
import { componentPackageThumbs, findPackageProfileByName, listPackageProfiles, packageRefData } from "@/server/packages";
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
  const packageThumbs = await componentPackageThumbs(db, [id]);
  const [categories, definitions, stockInfo, packages, locations] = await Promise.all([
    listCategories(db),
    listAttributeDefinitions(db, "component"),
    listStockForComponent(db, id),
    listPackageProfiles(db, "component"),
    listLocations(db),
  ]);
  const error = typeof searchParams.error === "string" ? searchParams.error : undefined;
  const notice = typeof searchParams.notice === "string" ? searchParams.notice : undefined;
  const specs = component.values
    .map((value) => {
      const text = value.dataType === "number"
        ? [value.valueNumber, value.unit].filter(Boolean).join(" ")
        : value.dataType === "boolean"
          ? value.valueBoolean === true ? "Yes" : value.valueBoolean === false ? "No" : ""
          : value.valueText ?? "";
      return { ...value, text, place: specPlacement(value) };
    })
    .filter((value) => value.text)
    .sort((a, b) => a.place.sort - b.place.sort || a.label.localeCompare(b.label));
  const detailPath = `/catalog/${id}`;
  const stockPage = slicePage(stockInfo.lots, readPage(searchParams.page));
  const packageSpec = specs.find((value) => value.code === "package");
  const packageProfile = findPackageProfileByName(packages, packageSpec?.text);
  const packageLink = packageProfile ? packageRefData(packageProfile, "component", detailPath) : null;

  return (
    <div className="grid gap-5">
      <PageHeader
        title={component.name}
        lede={[component.manufacturer, component.manufacturerPartNumber].filter(Boolean).join(" ") || "Unspecified manufacturer"}
        crumbs={[backCrumb("Catalog", "/catalog", searchParams.from), { label: component.name }]}
        actions={
          <>
            <StatusBadge value={component.lifecycle} />
            {component.manufacturerPartNumber ? <CopyButton value={component.manufacturerPartNumber} label="Copy part number" /> : null}
            <ActionPanel label="Receive" title={`Receive ${component.name}`} tone="quiet">
              <MovementForm
                parts={[{ id: component.id, label: component.manufacturerPartNumber || component.name }]}
                locations={locations.map((location) => ({ id: location.id, path: locationPath(locations, location.id) }))}
                defaultPartId={String(component.id)}
                returnTo={`/catalog/${component.id}`}
              />
            </ActionPanel>
          </>
        }
      />
      <Notice notice={notice} error={error} />
      <section className="flex flex-wrap items-start gap-4 rounded-lg border border-line bg-panel p-4">
        <Thumb src={component.imageUrl || packageThumbs.get(id)} alt={component.name} className="h-36 w-36" />
        <div className="flex flex-wrap gap-2">
          {component.datasheetUrl ? <ExternalLink href={component.datasheetUrl}>Datasheet</ExternalLink> : null}
          {component.supplierUrl ? <ExternalLink href={component.supplierUrl}>Supplier{component.supplierName ? ` · ${component.supplierName}` : ""}</ExternalLink> : null}
          <Link href={`/inventory?q=${encodeURIComponent(component.manufacturerPartNumber || component.name)}`} className="inline-flex items-center rounded-md border border-line px-3 py-1.5 text-sm hover:bg-paper">
            Manage in Inventory
          </Link>
        </div>
      </section>
      <Expandable initiallyOpen={Boolean(error)} closedLabel="Edit" summary={<span className="text-sm font-medium">Edit this part</span>}>
        <form action={updateComponentAction} className="grid gap-4">
          <input type="hidden" name="id" value={component.id} />
          <input type="hidden" name="version" value={component.version} />
          <section className="grid gap-3">
            <h2 className="text-sm font-semibold">Identity</h2>
            <Field label="Name" required><TextInput name="name" defaultValue={component.name} required /></Field>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Manufacturer"><TextInput name="manufacturer" defaultValue={component.manufacturer} /></Field>
              <Field label="Manufacturer part number"><TextInput name="manufacturerPartNumber" defaultValue={component.manufacturerPartNumber} className="font-mono" /></Field>
            </div>
            <Field label="Description"><TextArea name="description" rows={3} defaultValue={component.description} /></Field>
            <AccentField color={component.accentColor} />
          </section>
          <section className="grid gap-3">
            <h2 className="text-sm font-semibold">Classification</h2>
            <CategorySpecificationFields
              categories={categories.map((category) => ({ id: category.id, parentId: category.parentId, name: category.name, path: categoryPath(categories, category.id) }))}
              definitions={definitions.map((definition) => ({
                id: definition.id, code: definition.code, label: definition.label, unit: definition.unit, dataType: definition.dataType, categoryId: definition.categoryId,
                options: definition.options.map((option) => ({ id: option.id, value: option.value })),
              }))}
              initialCategoryId={component.categoryId ? String(component.categoryId) : ""}
              initialValues={Object.fromEntries(component.values.map((value) => [value.definitionId, value.valueNumber ?? value.valueText ?? (value.valueBoolean === true ? "true" : value.valueBoolean === false ? "false" : "")]))}
              packages={packages.map((profile) => ({ name: profile.name, dimensions: profile.dimensions, notes: profile.notes, images: profile.images.map((image) => ({ url: image.url, caption: image.caption })) }))}
            />
          </section>
          <section className="grid gap-3">
            <h2 className="text-sm font-semibold">Sourcing</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Datasheet URL"><TextInput name="datasheetUrl" type="url" defaultValue={component.datasheetUrl ?? ""} placeholder="https://" /></Field>
              <Field label="Image URL"><TextInput name="imageUrl" type="url" defaultValue={component.imageUrl ?? ""} placeholder="https://" /></Field>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <Field label="Supplier"><TextInput name="supplierName" defaultValue={component.supplierName} /></Field>
              <Field label="Supplier part number"><TextInput name="supplierPartNumber" defaultValue={component.supplierPartNumber} className="font-mono" /></Field>
              <Field label="Supplier URL"><TextInput name="supplierUrl" type="url" defaultValue={component.supplierUrl ?? ""} placeholder="https://" /></Field>
            </div>
          </section>
          <section className="grid gap-3">
            <h2 className="text-sm font-semibold">Notes</h2>
            <Field label="Notes"><TextArea name="notes" rows={2} defaultValue={component.notes} /></Field>
            <Field label="Lifecycle">
              <SelectInput name="lifecycle" defaultValue={component.lifecycle}>
                <option value="active">Active</option>
                <option value="archived">Archived</option>
              </SelectInput>
            </Field>
            <p className="text-xs text-muted">Archived models stay available to existing stock, tests, and bills of materials. They drop out of the default catalog list.</p>
          </section>
          <SubmitButton>Save component</SubmitButton>
        </form>
        <ConfirmButton
          action={deleteComponentAction}
          title={`Delete ${component.name}`}
          body="Only models not referenced by stock, physical items, or a bill of materials can be deleted."
          confirmLabel="Delete component"
          hidden={{ id: component.id }}
        >
          Delete
        </ConfirmButton>
      </Expandable>
      <section className="rounded-lg border border-line bg-panel p-4">
        <h2 className="mb-2 text-sm font-semibold">Stock · {stockInfo.total} {stockInfo.unit}</h2>
        {stockInfo.lots.length === 0 ? <p className="text-sm text-muted">No stock lots recorded yet.</p> : (
          <>
          <ul className="divide-y divide-line text-sm">
            {stockPage.rows.map((lot) => (
              <li key={lot.id} className="flex items-center justify-between py-1.5">
                <span>{lot.locationPath}</span>
                <span className="flex items-center gap-2">
                  <span className={`font-mono tabular-nums ${levelClass(lot.stockLevel)}`}>{lot.quantity} {lot.unit}</span>
                  <StatusBadge value={lot.stockLevel} />
                </span>
              </li>
            ))}
          </ul>
          <Pager
            page={stockPage.page}
            totalPages={stockPage.totalPages}
            href={(target) => mergeSearchHref(detailPath, searchParams, { page: target }, ["page"])}
          />
          </>
        )}
      </section>
      <section className="rounded-lg border border-line bg-panel p-4">
        <h2 className="mb-3 text-sm font-semibold">Specifications</h2>
        {component.description ? <p className="mb-3 whitespace-pre-wrap text-sm">{component.description}</p> : null}
        {component.notes ? <p className="mb-3 whitespace-pre-wrap text-sm text-muted">{component.notes}</p> : null}
        {specs.length === 0 ? <p className="text-sm text-muted">No specifications recorded yet.</p> : (
          <ul className="grid gap-2 sm:grid-cols-2 overflow-visible">
            {specs.map((value) => (
              <li key={value.id} className={`rounded-md px-3 py-2 text-sm ${specTone(value).chip}`}>
                <span className="block text-xs text-muted">{value.label}</span>
                {value.code === "package" && packageLink ? (
                  <PackageRefLink data={packageLink} className="font-mono tabular-nums" />
                ) : (
                  <span className="font-mono tabular-nums">{value.text}</span>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
