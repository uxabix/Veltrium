"use client";

import { useState, type ReactNode } from "react";

export function ChartSwitcher({
  charts,
}: {
  charts: { id: string; label: string; node: ReactNode }[];
}) {
  const [id, setId] = useState(charts[0]?.id ?? "");
  const current = charts.find((chart) => chart.id === id) ?? charts[0];
  return (
    <section className="grid gap-3">
      <div className="flex flex-wrap gap-1">
        {charts.map((chart) => (
          <button
            key={chart.id}
            type="button"
            onClick={() => setId(chart.id)}
            className={`rounded-md px-3 py-1.5 text-sm ${chart.id === current?.id ? "bg-accent text-white" : "border border-line bg-panel text-ink"}`}
          >
            {chart.label}
          </button>
        ))}
      </div>
      {current?.node}
    </section>
  );
}
