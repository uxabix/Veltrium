import Link from "next/link";
import { getDb } from "@/db/client";
import { DataTable, EmptyState, PageHeader } from "@/components/ui";
import { getComponentsForCompare } from "@/server/catalog";

export const dynamic = "force-dynamic";

export default async function ComparePage({
  searchParams,
}: {
  searchParams: Record<string, string | string[] | undefined>;
}) {
  const raw = searchParams.ids;
  const rawList = Array.isArray(raw) ? raw : raw ? raw.split(",") : [];
  const ids = rawList.map((v) => Number(v.trim())).filter((n) => Number.isInteger(n) && n > 0);

  const { items, attributes } = await getComponentsForCompare(await getDb(), ids);

  return (
    <div>
      <PageHeader
        title="Compare components"
        lede="Side-by-side specification comparison."
        actions={<Link href="/catalog" className="text-sm text-accent underline">Back to catalog</Link>}
      />
      {items.length < 2 ? (
        <EmptyState>
          Select at least 2 components in the <Link href="/catalog" className="text-accent underline">catalog</Link> to compare them side by side.
        </EmptyState>
      ) : (
        <DataTable>
          <thead className="bg-paper text-left text-xs uppercase tracking-wide text-muted">
            <tr>
              <th className="px-3 py-2">Property</th>
              {items.map((item) => (
                <th key={item.id} className="px-3 py-2">
                  <Link href={`/catalog/${item.id}`} className="text-accent underline">{item.name}</Link>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr className="border-t border-line">
              <td className="px-3 py-2 font-medium text-muted">Manufacturer</td>
              {items.map((item) => <td key={item.id} className="px-3 py-2">{item.manufacturer || "—"}</td>)}
            </tr>
            <tr className="border-t border-line">
              <td className="px-3 py-2 font-medium text-muted">MPN</td>
              {items.map((item) => <td key={item.id} className="px-3 py-2 font-mono text-xs">{item.manufacturerPartNumber || "—"}</td>)}
            </tr>
            <tr className="border-t border-line">
              <td className="px-3 py-2 font-medium text-muted">Category</td>
              {items.map((item) => <td key={item.id} className="px-3 py-2">{item.categoryName ?? "—"}</td>)}
            </tr>
            <tr className="border-t border-line">
              <td className="px-3 py-2 font-medium text-muted">Supplier</td>
              {items.map((item) => <td key={item.id} className="px-3 py-2">{item.supplierName || "—"}</td>)}
            </tr>
            <tr className="border-t border-line">
              <td className="px-3 py-2 font-medium text-muted">Datasheet</td>
              {items.map((item) => (
                <td key={item.id} className="px-3 py-2">
                  {item.datasheetUrl ? <a href={item.datasheetUrl} target="_blank" rel="noreferrer" className="text-accent underline">Link</a> : "—"}
                </td>
              ))}
            </tr>
            {attributes.map((attr) => {
              const formatted = items.map((item) => {
                const val = item.values.find((v) => v.definitionId === attr.id);
                if (!val) return "—";
                if (attr.dataType === "number") return attr.unit ? `${val.valueNumber} ${attr.unit}` : val.valueNumber ?? "—";
                if (attr.dataType === "boolean") return val.valueBoolean ? "Yes" : "No";
                return val.valueText ?? "—";
              });
              const distinct = new Set(formatted);
              const differs = distinct.size > 1;
              return (
                <tr key={attr.id} className={`border-t border-line ${differs ? "bg-amber-50/40" : ""}`}>
                  <td className="px-3 py-2 font-medium text-muted">
                    {attr.label}{attr.unit ? ` (${attr.unit})` : ""}
                  </td>
                  {formatted.map((text, idx) => (
                    <td key={items[idx]!.id} className="px-3 py-2 font-mono text-xs">{text}</td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </DataTable>
      )}
    </div>
  );
}
