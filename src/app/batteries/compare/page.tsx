import Link from "next/link";
import { getDb } from "@/db/client";
import { DataTable, EmptyState, PageHeader } from "@/components/ui";
import { ChartSwitcher } from "@/components/chart-switch";
import { CompareTrendChart } from "@/components/battery-chart";
import { getBatteriesForCompare } from "@/server/batteries";

export const dynamic = "force-dynamic";

export default async function CompareBatteriesPage({
  searchParams,
}: {
  searchParams: Record<string, string | string[] | undefined>;
}) {
  const raw = searchParams.ids;
  const rawList = Array.isArray(raw) ? raw : raw ? raw.split(",") : [];
  const ids = rawList.map((v) => Number(v.trim())).filter((n) => Number.isInteger(n) && n > 0);

  const items = await getBatteriesForCompare(await getDb(), ids);
  const colors = ["#1d4ed8", "#b91c1c", "#047857", "#7c3aed", "#b45309", "#0f766e"];

  return (
    <div>
      <PageHeader
        title="Compare battery cells"
        lede="Latest valid characteristics, baseline retention, and measurement conditions side by side."
        actions={<Link href="/batteries" className="text-sm text-accent underline">Back to Battery lab</Link>}
      />
      {items.length < 2 ? (
        <EmptyState>
          Select at least 2 cells in <Link href="/batteries" className="text-accent underline">Battery lab</Link> to compare them.
        </EmptyState>
      ) : (
        <div className="grid gap-4">
        <ChartSwitcher
          charts={[
            { id: "capacity", label: "Capacity", node: <CompareTrendChart title="Capacity (mAh)" series={items.map((item, index) => ({ name: item.code, color: colors[index % colors.length]!, points: item.analytics.capacitySeries }))} /> },
            { id: "ir", label: "Internal resistance", node: <CompareTrendChart title="Internal resistance (mΩ)" series={items.map((item, index) => ({ name: item.code, color: colors[index % colors.length]!, points: item.analytics.irSeries }))} /> },
            { id: "voltage", label: "Voltage", node: <CompareTrendChart title="Voltage (V)" series={items.map((item, index) => ({ name: item.code, color: colors[index % colors.length]!, points: item.analytics.voltageSeries }))} /> },
          ]}
        />
        <DataTable>
          <thead className="bg-paper text-left text-xs uppercase tracking-wide text-muted">
            <tr>
              <th className="px-3 py-2">Metric</th>
              {items.map((item) => (
                <th key={item.id} className="px-3 py-2 font-mono">
                  <Link href={`/batteries/${item.id}`} className="text-accent underline">{item.code}</Link>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr className="border-t border-line">
              <td className="px-3 py-2 font-medium text-muted">Model</td>
              {items.map((item) => (
                <td key={item.id} className="px-3 py-2">{item.manufacturer} {item.model}</td>
              ))}
            </tr>
            <tr className="border-t border-line">
              <td className="px-3 py-2 font-medium text-muted">Chemistry / Form</td>
              {items.map((item) => (
                <td key={item.id} className="px-3 py-2">{item.chemistry || "—"} · {item.formFactor || "—"}</td>
              ))}
            </tr>
            <tr className="border-t border-line">
              <td className="px-3 py-2 font-medium text-muted">Pack / Group</td>
              {items.map((item) => (
                <td key={item.id} className="px-3 py-2">{item.packGroup || "—"}</td>
              ))}
            </tr>
            <tr className="border-t border-line">
              <td className="px-3 py-2 font-medium text-muted">Status</td>
              {items.map((item) => (
                <td key={item.id} className="px-3 py-2 capitalize">{item.status.replace("_", " ")}</td>
              ))}
            </tr>
            <tr className="border-t border-line">
              <td className="px-3 py-2 font-medium text-muted">Latest Voltage</td>
              {items.map((item) => (
                <td key={item.id} className="px-3 py-2 font-mono text-xs">
                  {item.analytics.latestVoltage
                    ? `${item.analytics.latestVoltage.voltageV} V (${item.analytics.latestVoltage.testedAt.toISOString().slice(0, 10)})`
                    : "—"}
                </td>
              ))}
            </tr>
            <tr className="border-t border-line">
              <td className="px-3 py-2 font-medium text-muted">Latest IR</td>
              {items.map((item) => (
                <td key={item.id} className="px-3 py-2 font-mono text-xs">
                  {item.analytics.latestIr
                    ? `${item.analytics.latestIr.internalResistanceMohm} mΩ${item.analytics.latestIr.voltageV ? ` @ ${item.analytics.latestIr.voltageV} V` : ""} (${item.analytics.latestIr.testedAt.toISOString().slice(0, 10)})`
                    : "—"}
                </td>
              ))}
            </tr>
            <tr className="border-t border-line">
              <td className="px-3 py-2 font-medium text-muted">Latest Capacity</td>
              {items.map((item) => (
                <td key={item.id} className="px-3 py-2 font-mono text-xs">
                  {item.analytics.latestCapacity
                    ? `${item.analytics.latestCapacity.capacityMah} mAh${item.analytics.latestCapacity.energyWh ? ` / ${item.analytics.latestCapacity.energyWh} Wh` : ""} (${item.analytics.latestCapacity.testedAt.toISOString().slice(0, 10)})`
                    : "—"}
                </td>
              ))}
            </tr>
            <tr className="border-t border-line">
              <td className="px-3 py-2 font-medium text-muted">Baseline Capacity</td>
              {items.map((item) => (
                <td key={item.id} className="px-3 py-2 font-mono text-xs">
                  {item.analytics.baselineTest
                    ? `${item.analytics.baselineTest.capacityMah} mAh (${item.analytics.baselineTest.testedAt.toISOString().slice(0, 10)})`
                    : "—"}
                </td>
              ))}
            </tr>
            <tr className="border-t border-line">
              <td className="px-3 py-2 font-medium text-muted">Capacity Retention</td>
              {items.map((item) => (
                <td key={item.id} className="px-3 py-2 font-mono text-xs">
                  {item.analytics.retentionPct !== null ? (
                    <span className={!item.analytics.conditionsMatch ? "text-amber-700" : "text-ok"}>
                      {item.analytics.retentionPct}%{!item.analytics.conditionsMatch ? " (diff. conditions)" : ""}
                    </span>
                  ) : "—"}
                </td>
              ))}
            </tr>
            <tr className="border-t border-line">
              <td className="px-3 py-2 font-medium text-muted">Latest Cap. Conditions</td>
              {items.map((item) => {
                const t = item.analytics.latestCapacity;
                return (
                  <td key={item.id} className="px-3 py-2 text-xs">
                    {t ? [t.dischargeCurrentA ? `${t.dischargeCurrentA} A` : "", t.cutoffVoltageV ? `cutoff ${t.cutoffVoltageV} V` : "", t.equipment, t.conditions].filter(Boolean).join(" · ") || "Unspecified" : "—"}
                  </td>
                );
              })}
            </tr>
          </tbody>
        </DataTable>
        <p className="text-xs text-muted">Amber points use different conditions from that cell&apos;s baseline. Compare the condition row before treating retention numbers as equivalent.</p>
        </div>
      )}
    </div>
  );
}
