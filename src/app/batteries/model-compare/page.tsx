import Link from "next/link";
import { getDb } from "@/db/client";
import { DiffTable } from "@/components/interactions";
import { EmptyState, PageHeader } from "@/components/ui";
import { getBatteryModelsForCompare } from "@/server/batteries";

export const dynamic = "force-dynamic";

export default async function CompareBatteryModelsPage({
  searchParams,
}: {
  searchParams: Record<string, string | string[] | undefined>;
}) {
  const raw = searchParams.ids;
  const rawList = Array.isArray(raw) ? raw : raw ? raw.split(",") : [];
  const ids = rawList.map((value) => Number(value.trim())).filter((value) => Number.isInteger(value) && value > 0);
  const { items, attributes } = await getBatteryModelsForCompare(await getDb(), ids);
  const rows = [
    { label: "Manufacturer", values: items.map((item) => item.manufacturer || "—") },
    { label: "Model", values: items.map((item) => item.model || "—") },
    { label: "Chemistry", values: items.map((item) => item.chemistry || "—") },
    { label: "Form factor", values: items.map((item) => item.formFactor || "—") },
    { label: "Nominal V", values: items.map((item) => (item.nominalVoltageV ? `${item.nominalVoltageV} V` : "—")), numeric: true },
    { label: "Nominal mAh", values: items.map((item) => item.nominalCapacityMah ?? "—"), numeric: true },
    { label: "Max charge V", values: items.map((item) => (item.maxChargeVoltageV ? `${item.maxChargeVoltageV} V` : "—")), numeric: true },
    { label: "Cutoff V", values: items.map((item) => (item.cutoffVoltageV ? `${item.cutoffVoltageV} V` : "—")), numeric: true },
    { label: "Lifecycle", values: items.map((item) => item.lifecycle) },
    ...attributes.map((attr) => {
      const values = items.map((item) => {
        const val = item.attributes.find((value) => value.definitionId === attr.id);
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
        title="Compare battery models"
        lede="Catalog specifications and nominal ratings side by side."
        crumbs={[{ href: "/batteries?view=models", label: "Models" }, { label: "Compare" }]}
      />
      {items.length < 2 ? (
        <EmptyState>
          Select at least 2 models on the <Link href="/batteries?view=models" className="text-accent">Models</Link> tab to compare them.
        </EmptyState>
      ) : (
        <DiffTable
          columns={items.map((item) => ({
            id: String(item.id),
            name: [item.manufacturer, item.model].filter(Boolean).join(" ") || item.model,
            href: `/batteries?view=models#model-${item.id}`,
          }))}
          rows={rows}
        />
      )}
    </div>
  );
}