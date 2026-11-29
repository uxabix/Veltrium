import Link from "next/link";
import { getDb } from "@/db/client";
import { DataTable, EmptyState, Field, Notice, PageHeader, SelectInput, TextInput } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { listAttributeDefinitions, listCategories, searchComponents } from "@/server/catalog";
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
    includeArchived: read("archived") === "1",
  });
  const db = await getDb();
  const [categories, definitions, rows] = await Promise.all([
    listCategories(db),
    listAttributeDefinitions(db, "component"),
    searchComponents(db, filters),
  ]);

  return (
    <div>
      <PageHeader
        title="Component catalog"
        lede="Component models and the specifications you filter on. Quantities live in Inventory."
        actions={
          <Link href="/catalog/new" className="rounded bg-accent px-3 py-1.5 text-sm text-white">
            Add component
          </Link>
        }
      />
      <Notice notice={read("notice")} error={read("error")} />
      <form className="mb-4 grid gap-3 border border-line bg-panel p-3 md:grid-cols-6" action="/catalog">
        <Field label="Search">
          <TextInput name="q" defaultValue={filters.q} placeholder="Name or part number" />
        </Field>
        <Field label="Category">
          <SelectInput name="category" defaultValue={filters.categoryId ? String(filters.categoryId) : ""}>
            <option value="">All</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>{category.name}</option>
            ))}
          </SelectInput>
        </Field>
        <Field label="Specification">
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
            <option value="contains">Contains</option>
          </SelectInput>
        </Field>
        <Field label="Value">
          <TextInput name="value" defaultValue={filters.value} />
        </Field>
        <div className="flex items-end gap-3">
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="archived" value="1" defaultChecked={filters.includeArchived} />
            Archived
          </label>
          <SubmitButton>Filter</SubmitButton>
        </div>
      </form>
      <p className="mb-3 text-xs text-muted">
        <Link href="/catalog/attributes" className="text-accent underline">Manage specifications</Link>
      </p>
      {rows.length === 0 ? (
        <EmptyState>No components match this filter.</EmptyState>
      ) : (
        <DataTable>
          <thead className="bg-paper text-left text-xs uppercase tracking-wide text-muted">
            <tr>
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
                <td className="px-3 py-2 font-mono text-xs">
                  <Link href={`/catalog/${row.id}`} className="text-accent underline">
                    {row.manufacturerPartNumber || "—"}
                  </Link>
                  <div className="text-muted">{row.manufacturer}</div>
                </td>
                <td className="px-3 py-2">{row.name}</td>
                <td className="px-3 py-2">{row.categoryName ?? "—"}</td>
                <td className="px-3 py-2 font-mono text-xs">{row.specs.join(" · ") || "—"}</td>
                <td className="px-3 py-2 capitalize">{row.lifecycle}</td>
              </tr>
            ))}
          </tbody>
        </DataTable>
      )}
    </div>
  );
}
