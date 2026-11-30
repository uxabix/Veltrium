import Link from "next/link";
import { getDb } from "@/db/client";
import { DataTable, EmptyState, Field, Notice, PageHeader, SelectInput, TextInput } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { categoryPath, listAttributeDefinitions, listCategories, searchComponentsPaged } from "@/server/catalog";
import { specTone } from "@/lib/spec-color";
import { catalogFilterSchema } from "@/server/validators";

export const dynamic = "force-dynamic";

export default async function CatalogPage({
  searchParams,
}: {
  searchParams: Record<string, string | string[] | undefined>;
}) {
  const read = (key: string) => {
    const value = searchParams[key];
    return Array.isArray(value) ? value[0] : value;
  };
  const filters = catalogFilterSchema.parse({
    q: read("q") ?? "",
    categoryId: read("category") ?? "",
    attributeId: read("attribute") ?? "",
    operator: read("operator") || undefined,
    value: read("value") ?? "",
    valueMax: read("valueMax") ?? "",
    attributeId2: read("attribute2") ?? "",
    operator2: read("operator2") || undefined,
    value2: read("value2") ?? "",
    valueMax2: read("valueMax2") ?? "",
    sort: read("sort") || undefined,
    page: read("page") || undefined,
    includeArchived: read("archived") === "1",
  });
  const db = await getDb();
  const [categories, definitions, result] = await Promise.all([
    listCategories(db),
    listAttributeDefinitions(db, "component"),
    searchComponentsPaged(db, filters),
  ]);
  const { rows, total, page, totalPages } = result;

  const pageHref = (targetPage: number) => {
    const params = new URLSearchParams();
    if (filters.q) params.set("q", filters.q);
    if (filters.categoryId) params.set("category", String(filters.categoryId));
    if (filters.attributeId) params.set("attribute", String(filters.attributeId));
    if (filters.operator) params.set("operator", filters.operator);
    if (filters.value) params.set("value", filters.value);
    if (filters.valueMax) params.set("valueMax", filters.valueMax);
    if (filters.attributeId2) params.set("attribute2", String(filters.attributeId2));
    if (filters.operator2) params.set("operator2", filters.operator2);
    if (filters.value2) params.set("value2", filters.value2);
    if (filters.valueMax2) params.set("valueMax2", filters.valueMax2);
    if (filters.sort && filters.sort !== "name_asc") params.set("sort", filters.sort);
    if (filters.includeArchived) params.set("archived", "1");
    params.set("page", String(targetPage));
    return `/catalog?${params.toString()}`;
  };

  return (
    <div>
      <PageHeader
        title="Component catalog"
        lede="Component models and the specifications you filter on. Quantities live in Inventory."
        actions={
          <div className="flex flex-wrap gap-2">
            <Link href="/finder" className="rounded border border-line px-3 py-1.5 text-sm">Parametric search</Link>
            <Link href="/catalog/new" className="rounded bg-accent px-3 py-1.5 text-sm text-white">Add component</Link>
          </div>
        }
      />
      <Notice notice={read("notice")} error={read("error")} />
      <form className="mb-4 grid gap-3 border border-line bg-panel p-3" action="/catalog">
        <div className="grid gap-3 md:grid-cols-4">
          <Field label="Search">
            <TextInput name="q" defaultValue={filters.q} placeholder="Name, MPN, supplier..." />
          </Field>
          <Field label="Category">
            <SelectInput name="category" defaultValue={filters.categoryId ? String(filters.categoryId) : ""}>
              <option value="">All</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>{categoryPath(categories, category.id)}</option>
              ))}
            </SelectInput>
          </Field>
          <Field label="Sort">
            <SelectInput name="sort" defaultValue={filters.sort}>
              <option value="name_asc">Name (A–Z)</option>
              <option value="name_desc">Name (Z–A)</option>
              <option value="manufacturer">Manufacturer (A–Z)</option>
              <option value="newest">Newest first</option>
            </SelectInput>
          </Field>
          <div className="flex items-end gap-3">
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" name="archived" value="1" defaultChecked={filters.includeArchived} />
              Archived
            </label>
            <SubmitButton>Filter</SubmitButton>
          </div>
        </div>

        <div className="grid gap-3 border-t border-line pt-3 md:grid-cols-4">
          <Field label="Specification 1">
            <SelectInput name="attribute" defaultValue={filters.attributeId ? String(filters.attributeId) : ""}>
              <option value="">Any</option>
              {definitions.map((definition) => (
                <option key={definition.id} value={definition.id}>
                  {definition.label}{definition.unit ? ` (${definition.unit})` : ""}
                </option>
              ))}
            </SelectInput>
          </Field>
          <Field label="Comparison">
            <SelectInput name="operator" defaultValue={filters.operator ?? "eq"}>
              <option value="eq">Equals</option>
              <option value="gte">At least</option>
              <option value="lte">At most</option>
              <option value="range">Range (min–max)</option>
              <option value="contains">Contains</option>
            </SelectInput>
          </Field>
          <Field label="Value / Min">
            <TextInput name="value" defaultValue={filters.value} />
          </Field>
          <Field label="Max (for range)">
            <TextInput name="valueMax" defaultValue={filters.valueMax} />
          </Field>
        </div>

        <div className="grid gap-3 border-t border-line pt-3 md:grid-cols-4">
          <Field label="Specification 2">
            <SelectInput name="attribute2" defaultValue={filters.attributeId2 ? String(filters.attributeId2) : ""}>
              <option value="">Any</option>
              {definitions.map((definition) => (
                <option key={definition.id} value={definition.id}>
                  {definition.label}{definition.unit ? ` (${definition.unit})` : ""}
                </option>
              ))}
            </SelectInput>
          </Field>
          <Field label="Comparison">
            <SelectInput name="operator2" defaultValue={filters.operator2 ?? "eq"}>
              <option value="eq">Equals</option>
              <option value="gte">At least</option>
              <option value="lte">At most</option>
              <option value="range">Range (min–max)</option>
              <option value="contains">Contains</option>
            </SelectInput>
          </Field>
          <Field label="Value / Min">
            <TextInput name="value2" defaultValue={filters.value2} />
          </Field>
          <Field label="Max (for range)">
            <TextInput name="valueMax2" defaultValue={filters.valueMax2} />
          </Field>
        </div>
      </form>

      <div className="mb-3 flex flex-wrap items-center justify-between gap-3 text-xs text-muted">
        <Link href="/catalog/attributes" className="text-accent underline">Manage specifications &amp; categories</Link>
        <span>{total} {total === 1 ? "component" : "components"}</span>
      </div>

      {rows.length === 0 ? (
        <EmptyState>No components match this filter.</EmptyState>
      ) : (
        <form action="/catalog/compare" method="get">
          <div className="mb-2 flex items-center justify-between gap-3">
            <p className="text-xs text-muted">Tick 2 or more components to compare specifications side by side.</p>
            <button type="submit" className="rounded border border-line bg-panel px-3 py-1 text-xs font-medium text-ink hover:bg-paper">
              Compare selected
            </button>
          </div>
          <DataTable>
            <thead className="bg-paper text-left text-xs uppercase tracking-wide text-muted">
              <tr>
                <th className="w-8 px-3 py-2">Cmp</th>
                <th className="px-3 py-2">Part number</th>
                <th className="px-3 py-2">Name</th>
                <th className="px-3 py-2">Category</th>
                <th className="px-3 py-2">Specifications</th>
                <th className="px-3 py-2">State</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id} className="border-t border-line">
                  <td className="px-3 py-2">
                    <input type="checkbox" name="ids" value={row.id} aria-label={`Compare ${row.name}`} />
                  </td>
                  <td className="px-3 py-2 font-mono text-xs">
                    <Link href={`/catalog/${row.id}`} className="text-accent underline">
                      {row.manufacturerPartNumber || "—"}
                    </Link>
                    <div className="text-muted">{row.manufacturer}</div>
                  </td>
                  <td className="px-3 py-2">
                    <Link href={`/catalog/${row.id}`} className="hover:underline">{row.name}</Link>
                    {row.supplierName ? <div className="text-xs text-muted">{row.supplierName}</div> : null}
                  </td>
                  <td className="px-3 py-2">{row.categoryName ?? "—"}</td>
                  <td className="px-3 py-2">
                    {row.specs.length === 0 ? (
                      <span className="text-xs text-muted">—</span>
                    ) : (
                      <div className="flex flex-wrap gap-1">
                        {row.specs.map((spec) => (
                          <span key={spec.text} className={`rounded px-1.5 py-0.5 font-mono text-xs ${specTone(spec).chip}`}>
                            {spec.text}
                          </span>
                        ))}
                      </div>
                    )}
                  </td>
                  <td className="px-3 py-2 capitalize">{row.lifecycle}</td>
                </tr>
              ))}
            </tbody>
          </DataTable>
        </form>
      )}

      {totalPages > 1 ? (
        <div className="mt-4 flex items-center justify-between text-sm">
          <span className="text-xs text-muted">Page {page} of {totalPages}</span>
          <div className="flex gap-2">
            {page > 1 ? (
              <Link href={pageHref(page - 1)} className="rounded border border-line bg-panel px-3 py-1 text-xs">Previous</Link>
            ) : null}
            {page < totalPages ? (
              <Link href={pageHref(page + 1)} className="rounded border border-line bg-panel px-3 py-1 text-xs">Next</Link>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
