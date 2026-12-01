import Link from "next/link";
import { Search } from "lucide-react";
import { ClickRows, ComparePicker } from "@/components/interactions";
import { buttonClass } from "@/components/styles";
import { Thumb } from "@/components/thumb";
import { DataTable, EmptyState, Field, FilterChips, PageHeader, Pager, SelectInput, StatusBadge, TextInput } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { getDb } from "@/db/client";
import { withFrom } from "@/lib/paging";
import { specTone } from "@/lib/spec-color";
import { categoryPath, listCategories, searchComponentsPaged } from "@/server/catalog";
import { onHandByComponent } from "@/server/inventory";
import { componentPackageThumbs } from "@/server/packages";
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
    pageSize: read("pageSize") || undefined,
    includeArchived: read("archived") === "1",
  });
  const db = await getDb();
  const [categories, result, totals] = await Promise.all([
    listCategories(db),
    searchComponentsPaged(db, filters),
    onHandByComponent(db),
  ]);
  const { rows, total, page, totalPages, pageSize } = result;
  const packageThumbs = await componentPackageThumbs(db, rows.map((row) => row.id));

  const pageHref = (targetPage: number, size = pageSize) => {
    const params = new URLSearchParams();
    if (filters.q) params.set("q", filters.q);
    if (filters.categoryId) params.set("category", String(filters.categoryId));
    if (filters.sort && filters.sort !== "name_asc") params.set("sort", filters.sort);
    if (filters.includeArchived) params.set("archived", "1");
    if (size !== 25) params.set("pageSize", String(size));
    params.set("page", String(targetPage));
    return `/catalog?${params.toString()}`;
  };
  const clear = (key: string) => {
    const params = new URLSearchParams();
    if (key !== "q" && filters.q) params.set("q", filters.q);
    if (key !== "category" && filters.categoryId) params.set("category", String(filters.categoryId));
    if (key !== "archived" && filters.includeArchived) params.set("archived", "1");
    return `/catalog${params.toString() ? `?${params}` : ""}`;
  };
  const categoryName = filters.categoryId ? categoryPath(categories, filters.categoryId) : "";

  return (
    <div>
      <PageHeader
        title="Component catalog"
        lede="Component models and the specifications you filter on. Quantities live in Inventory. Parametric ranges live in Finder."
        crumbs={[{ href: "/", label: "Laboratory" }, { label: "Catalog" }]}
        actions={
          <>
            <Link href="/finder" className={buttonClass.quiet}><Search className="h-4 w-4" /> Parametric search</Link>
            <Link href="/catalog/new" className={buttonClass.primary}>Add component</Link>
          </>
        }
      />
      <form className="mb-3 grid gap-3 rounded-lg border border-line bg-panel p-3 md:grid-cols-[1.4fr_1fr_auto_auto_auto]" action="/catalog">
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
        <Field label="Page size">
          <SelectInput name="pageSize" defaultValue={String(pageSize)}>
            <option value="25">25</option>
            <option value="50">50</option>
            <option value="100">100</option>
          </SelectInput>
        </Field>
        <div className="flex items-end gap-3">
          <label className="flex items-center gap-2 pb-2 text-sm">
            <input type="checkbox" name="archived" value="1" defaultChecked={filters.includeArchived} />
            Archived
          </label>
          <SubmitButton>Filter</SubmitButton>
        </div>
      </form>
      <FilterChips
        chips={[
          filters.q ? { label: `Search: ${filters.q}`, href: clear("q") } : null,
          categoryName ? { label: categoryName, href: clear("category") } : null,
          filters.includeArchived ? { label: "Including archived", href: clear("archived") } : null,
        ].filter((chip): chip is { label: string; href: string } => Boolean(chip))}
      />
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3 text-xs text-muted">
        <Link href="/catalog/attributes" className="text-accent">Manage specifications and categories</Link>
        <span>{total} {total === 1 ? "component" : "components"}</span>
      </div>
      {rows.length === 0 ? (
        <EmptyState action={<Link href="/catalog/new" className={buttonClass.primary}>Add component</Link>}>
          No components match this filter.
        </EmptyState>
      ) : (
        <ComparePicker action="/catalog/compare">
          <ClickRows>
            <DataTable>
              <thead className="bg-paper text-left text-xs text-muted">
                <tr>
                  <th className="w-8 px-3 py-2"><input type="checkbox" data-select-all="true" aria-label="Select page" /></th>
                  <th className="px-3 py-2">Part</th>
                  <th className="px-3 py-2">Category</th>
                  <th className="px-3 py-2">Specifications</th>
                  <th className="px-3 py-2">On hand</th>
                  <th className="px-3 py-2">State</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id} data-href={withFrom(`/catalog/${row.id}`, pageHref(page))} className="cursor-pointer border-t border-line hover:bg-paper">
                    <td className="px-3 py-2">
                      <input type="checkbox" name="ids" value={row.id} aria-label={`Compare ${row.name}`} />
                    </td>
                    <td className="px-3 py-2">
                      <div className="flex items-center gap-3">
                        <Thumb src={row.imageUrl || packageThumbs.get(row.id)} alt="" className="h-10 w-10" />
                        <div>
                          <Link href={withFrom(`/catalog/${row.id}`, pageHref(page))} className="font-medium hover:underline">{row.name}</Link>
                          <div className="font-mono text-xs text-muted">{row.manufacturerPartNumber || "—"} · {row.manufacturer || "No manufacturer"}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-2">{row.categoryName ?? "—"}</td>
                    <td className="px-3 py-2">
                      {row.specs.length === 0 ? <span className="text-xs text-muted">—</span> : (
                        <div className="flex flex-wrap gap-1">
                          {row.specs.slice(0, 3).map((spec) => (
                            <span key={spec.text} className={`rounded px-1.5 py-0.5 font-mono text-xs ${specTone(spec).chip}`}>{spec.text}</span>
                          ))}
                          {row.specs.length > 3 ? <span className="text-xs text-muted">+{row.specs.length - 3}</span> : null}
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-2 font-mono text-xs tabular-nums">{totals.get(row.id) ?? "0"}</td>
                    <td className="px-3 py-2"><StatusBadge value={row.lifecycle} /></td>
                  </tr>
                ))}
              </tbody>
            </DataTable>
          </ClickRows>
        </ComparePicker>
      )}
      <Pager page={page} totalPages={totalPages} href={pageHref} />
    </div>
  );
}
