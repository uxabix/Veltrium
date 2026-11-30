import Link from "next/link";
import { getDb } from "@/db/client";
import { DiffTable } from "@/components/interactions";
import { EmptyState, PageHeader } from "@/components/ui";
import { getComponentsForCompare } from "@/server/catalog";

export const dynamic = "force-dynamic";

export default async function ComparePage({
  searchParams,
}: {
  searchParams: Record<string, string | string[] | undefined>;
}) {
  const raw = searchParams.ids;
  const rawList = Array.isArray(raw) ? raw : raw ? raw.split(",") : [];
  const ids = rawList.map((value) => Number(value.trim())).filter((value) => Number.isInteger(value) && value > 0);
  const { items, attributes } = await getComponentsForCompare(await getDb(), ids);
  const rows = [
    { label: "Manufacturer", values: items.map((item) => item.manufacturer || "—") },
    { label: "MPN", values: items.map((item) => item.manufacturerPartNumber || "—") },
    { label: "Category", values: items.map((item) => item.categoryName ?? "—") },
    { label: "Supplier", values: items.map((item) => item.supplierName || "—") },
    { label: "Datasheet", values: items.map((item) => item.datasheetUrl ? "Link" : "—") },
    ...attributes.map((attr) => {
      const values = items.map((item) => {
        const val = item.values.find((value) => value.definitionId === attr.id);
        if (!val) return "—";
        if (attr.dataType === "number") return attr.unit ? `${val.valueNumber} ${attr.unit}` : val.valueNumber ?? "—";
        if (attr.dataType === "boolean") return val.valueBoolean ? "Yes" : "No";
        return val.valueText ?? "—";
      });
      return { label: `${attr.label}${attr.unit ? ` (${attr.unit})` : ""}`, values, numeric: attr.dataType === "number" };
    }),
  ];

  return (
    <div>
      <PageHeader
        title="Compare components"
        lede="Differing rows are tinted. The lowest and highest numbers in a differing row are emphasized."
        crumbs={[{ href: "/catalog", label: "Catalog" }, { label: "Compare" }]}
      />
      {items.length < 2 ? (
        <EmptyState>
          Select at least 2 components in the <Link href="/catalog" className="text-accent">catalog</Link> to compare them side by side.
        </EmptyState>
      ) : (
        <DiffTable columns={items.map((item) => ({ id: String(item.id), name: item.name, href: `/catalog/${item.id}` }))} rows={rows} />
      )}
    </div>
  );
}
