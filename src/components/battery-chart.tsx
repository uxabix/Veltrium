"use client";

import { useState } from "react";
import type { BatteryTrendPoint } from "@/server/batteries";

export function BatteryTrendChart({
  title,
  points,
  color = "#1d4ed8",
  warnMixedConditions = false,
}: {
  title: string;
  points: BatteryTrendPoint[];
  color?: string;
  warnMixedConditions?: boolean;
}) {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(
    points.length > 0 ? points.length - 1 : null,
  );

  if (points.length === 0) {
    return (
      <div className="border border-line bg-panel p-4">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-muted">{title}</h3>
        <p className="mt-2 text-xs text-muted">No valid measurements recorded yet.</p>
      </div>
    );
  }

  const width = 520;
  const height = 180;
  const padLeft = 52;
  const padRight = 18;
  const padTop = 18;
  const padBottom = 28;
  const innerW = width - padLeft - padRight;
  const innerH = height - padTop - padBottom;

  const values = points.map((p) => p.value);
  const rawMin = Math.min(...values);
  const rawMax = Math.max(...values);
  const span = rawMax - rawMin;
  const minVal = span === 0 ? rawMin * 0.95 : rawMin - span * 0.12;
  const maxVal = span === 0 ? (rawMax === 0 ? 1 : rawMax * 1.05) : rawMax + span * 0.12;
  const yRange = maxVal - minVal || 1;

  const coords = points.map((point, idx) => {
    const x = points.length === 1 ? padLeft + innerW / 2 : padLeft + (idx / (points.length - 1)) * innerW;
    const y = padTop + innerH - ((point.value - minVal) / yRange) * innerH;
    return { x, y, point, idx };
  });

  const polyline = coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(" ");
  const active = selectedIndex !== null ? coords[selectedIndex] ?? coords[coords.length - 1]! : coords[coords.length - 1]!;
  const unit = points[0]?.unit ?? "";

  return (
    <div className="border border-line bg-panel p-4">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-muted">{title}</h3>
        <span className="font-mono text-xs text-ink">
          Latest: {points[points.length - 1]!.value} {unit}
        </span>
      </div>

      {warnMixedConditions ? (
        <p className="callout-warn mb-2 px-2 py-1 text-xs">
          Warning: tests with differing conditions are marked in amber and are not directly equivalent.
        </p>
      ) : null}

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="mx-auto w-full max-w-xl select-none overflow-visible"
        role="img"
        aria-label={title}
      >
        {/* Horizontal gridlines */}
        {[0, 0.5, 1].map((frac) => {
          const y = padTop + innerH * (1 - frac);
          const val = minVal + yRange * frac;
          return (
            <g key={frac}>
              <line x1={padLeft} x2={width - padRight} y1={y} y2={y} stroke="var(--chart-grid)" strokeDasharray="3 3" />
              <text x={padLeft - 6} y={y + 3} textAnchor="end" fontSize="10" fill="var(--chart-label)">
                {val >= 100 ? Math.round(val) : val.toFixed(2)}
              </text>
            </g>
          );
        })}

        {/* Line connecting points */}
        {coords.length > 1 ? (
          <polyline fill="none" stroke={color} strokeWidth="2" points={polyline} />
        ) : null}

        {/* Data points */}
        {coords.map(({ x, y, point, idx }) => {
          const isSelected = active.idx === idx;
          const diffCond = !point.matchesBaseline;
          const fill = diffCond ? "var(--panel)" : color;
          const stroke = diffCond ? "var(--chart-warn)" : color;
          return (
            <g
              key={point.id}
              className="cursor-pointer"
              onMouseEnter={() => setSelectedIndex(idx)}
              onClick={() => setSelectedIndex(idx)}
            >
              <circle cx={x} cy={y} r={isSelected ? 6 : 4} fill={fill} stroke={stroke} strokeWidth={isSelected ? 2.5 : 2} />
              <title>{`${point.dateLabel}: ${point.value} ${point.unit}${point.conditions ? ` (${point.conditions})` : ""}`}</title>
            </g>
          );
        })}

        {/* X axis first and last date labels */}
        <text x={padLeft} y={height - 6} textAnchor="start" fontSize="10" fill="var(--chart-label)">
          {points[0]!.dateLabel}
        </text>
        {points.length > 1 ? (
          <text x={width - padRight} y={height - 6} textAnchor="end" fontSize="10" fill="var(--chart-label)">
            {points[points.length - 1]!.dateLabel}
          </text>
        ) : null}
      </svg>

      {/* Interactive tooltip / detail panel */}
      <div className="mt-2 border-t border-line pt-2 text-xs">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <span className="font-mono font-medium">
            {active.point.dateIso.replace("T", " ").slice(0, 16)} — {active.point.value} {active.point.unit}
          </span>
          {!active.point.matchesBaseline ? (
            <span className="text-amber">Different test conditions vs baseline</span>
          ) : null}
        </div>
        <div className="mt-0.5 text-muted">
          {[
            active.point.equipment,
            active.point.method,
            active.point.dischargeCurrentA ? `${active.point.dischargeCurrentA} A` : "",
            active.point.cutoffVoltageV ? `cutoff ${active.point.cutoffVoltageV} V` : "",
            active.point.energyWh ? `${active.point.energyWh} Wh` : "",
            active.point.voltageV && active.point.unit === "mΩ" ? `@ ${active.point.voltageV} V` : "",
            active.point.temperatureC ? `${active.point.temperatureC} °C` : "",
            active.point.conditions,
          ]
            .filter(Boolean)
            .join(" · ") || "No condition details recorded"}
        </div>
      </div>
    </div>
  );
}

export type CompareSeries = {
  name: string;
  color: string;
  points: BatteryTrendPoint[];
};

export function CompareTrendChart({ title, series }: { title: string; series: CompareSeries[] }) {
  const plotted = series.filter((item) => item.points.length > 0);
  const [hoverId, setHoverId] = useState<string | null>(null);
  if (plotted.length === 0) {
    return (
      <div className="border border-line bg-panel p-4">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-muted">{title}</h3>
        <p className="mt-2 text-xs text-muted">No valid measurements to compare.</p>
      </div>
    );
  }

  const width = 640;
  const height = 220;
  const padLeft = 52;
  const padRight = 16;
  const padTop = 16;
  const padBottom = 28;
  const innerW = width - padLeft - padRight;
  const innerH = height - padTop - padBottom;
  const times = plotted.flatMap((item) => item.points.map((point) => new Date(point.dateIso).getTime()));
  const values = plotted.flatMap((item) => item.points.map((point) => point.value));
  const tMin = Math.min(...times);
  const tMax = Math.max(...times);
  const tSpan = tMax - tMin || 1;
  const rawMin = Math.min(...values);
  const rawMax = Math.max(...values);
  const span = rawMax - rawMin;
  const minVal = span === 0 ? rawMin * 0.95 : rawMin - span * 0.12;
  const maxVal = span === 0 ? (rawMax === 0 ? 1 : rawMax * 1.05) : rawMax + span * 0.12;
  const yRange = maxVal - minVal || 1;
  const flat = plotted.flatMap((item) =>
    item.points.map((point) => {
      const t = new Date(point.dateIso).getTime();
      const x = padLeft + ((t - tMin) / tSpan) * innerW;
      const y = padTop + innerH - ((point.value - minVal) / yRange) * innerH;
      return { ...point, x, y, name: item.name, color: item.color, key: `${item.name}-${point.id}` };
    }),
  );
  const active = flat.find((point) => point.key === hoverId) ?? flat[flat.length - 1]!;

  return (
    <div className="border border-line bg-panel p-4">
      <h3 className="text-xs font-semibold uppercase tracking-wide text-muted">{title}</h3>
      <ul className="mt-2 flex flex-wrap gap-3 text-xs">
        {plotted.map((item) => (
          <li key={item.name} className="flex items-center gap-1">
            <span className="inline-block h-2 w-2" style={{ background: item.color }} />
            {item.name}
          </li>
        ))}
      </ul>
      <svg viewBox={`0 0 ${width} ${height}`} className="mx-auto mt-2 w-full max-w-3xl overflow-visible" role="img" aria-label={title}>
        {[0, 0.5, 1].map((frac) => {
          const y = padTop + innerH * (1 - frac);
          const val = minVal + yRange * frac;
          return (
            <g key={frac}>
              <line x1={padLeft} x2={width - padRight} y1={y} y2={y} stroke="var(--chart-grid)" strokeDasharray="3 3" />
              <text x={padLeft - 6} y={y + 3} textAnchor="end" fontSize="10" fill="var(--chart-label)">
                {val >= 100 ? Math.round(val) : val.toFixed(2)}
              </text>
            </g>
          );
        })}
        {plotted.map((item) => {
          const points = flat.filter((point) => point.name === item.name);
          return (
            <g key={item.name}>
              {points.length > 1 ? (
                <polyline fill="none" stroke={item.color} strokeWidth="2" points={points.map((point) => `${point.x},${point.y}`).join(" ")} />
              ) : null}
              {points.map((point) => (
                <g key={point.key} onMouseEnter={() => setHoverId(point.key)} onClick={() => setHoverId(point.key)}>
                  <circle cx={point.x} cy={point.y} r={active.key === point.key ? 6 : 4} fill={point.matchesBaseline ? item.color : "var(--panel)"} stroke={point.matchesBaseline ? item.color : "var(--chart-warn)"} strokeWidth="2" />
                  <title>{`${point.name} · ${point.dateLabel}: ${point.value} ${point.unit}`}</title>
                </g>
              ))}
            </g>
          );
        })}
        <text x={padLeft} y={height - 6} fontSize="10" fill="var(--chart-label)">{new Date(tMin).toISOString().slice(0, 10)}</text>
        <text x={width - padRight} y={height - 6} textAnchor="end" fontSize="10" fill="var(--chart-label)">{new Date(tMax).toISOString().slice(0, 10)}</text>
      </svg>
      <p className="mt-2 font-mono text-xs">
        {active.name} · {active.dateIso.replace("T", " ").slice(0, 16)} · {active.value} {active.unit}
      </p>
      <p className="text-xs text-muted">
        {[active.equipment, active.method, active.conditions, active.temperatureC ? `${active.temperatureC} °C` : ""].filter(Boolean).join(" · ") || "No condition details recorded"}
        {active.matchesBaseline ? "" : " · Different conditions from that cell's baseline"}
      </p>
    </div>
  );
}
