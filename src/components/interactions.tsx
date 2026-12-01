"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Columns2, X } from "lucide-react";
import { buttonClass } from "@/components/styles";

type PickedRow = { id: string; label: string; kind?: string };

function syncCompareRoot(root: HTMLElement) {
  const boxes = [...root.querySelectorAll<HTMLInputElement>('input[name="ids"]')];
  const selected = boxes.filter((box) => box.checked);
  const kinds = new Set(
    selected.map((box) => box.dataset.compareKind).filter((value): value is string => Boolean(value)),
  );
  const hasRoutes = root.dataset.compareRoutes === "true";
  const mixed = hasRoutes && kinds.size > 1;

  root.querySelectorAll("tr").forEach((row) => {
    const box = row.querySelector<HTMLInputElement>('input[name="ids"]');
    if (!box) return;
    row.toggleAttribute("data-selected", box.checked);
  });
  const all = root.querySelector<HTMLInputElement>('input[data-select-all="true"]');
  if (all) all.checked = boxes.length > 0 && selected.length === boxes.length;

  return { selected, kinds, mixed };
}

function removeOne(root: HTMLElement, id: string) {
  const box = [...root.querySelectorAll<HTMLInputElement>('input[name="ids"]')].find((item) => item.value === id);
  if (box) box.checked = false;
}

function navigateCompare(root: HTMLElement, action: string, routes?: Record<string, string>) {
  const boxes = [...root.querySelectorAll<HTMLInputElement>('input[name="ids"]')].filter((box) => box.checked);
  if (boxes.length < 2) return;
  const ids = [...new Set(boxes.map((box) => box.value))].join(",");
  if (routes) {
    const kinds = new Set(boxes.map((box) => box.dataset.compareKind).filter(Boolean));
    if (kinds.size !== 1) return;
    const kind = kinds.values().next().value as string;
    const target = routes[kind] ?? action;
    window.location.assign(`${target}?ids=${ids}`);
    return;
  }
  window.location.assign(`${action}?ids=${ids}`);
}

export function ComparePicker({
  action,
  children,
  routes,
}: {
  action: string;
  children: ReactNode;
  /** When set, routes compare by `data-compare-kind` on each checkbox (e.g. part → catalog, cell → batteries). */
  routes?: Record<string, string>;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [picked, setPicked] = useState<PickedRow[]>([]);
  const [mixedKinds, setMixedKinds] = useState(false);

  function refresh() {
    const root = rootRef.current;
    if (!root) return;
    const { selected, mixed } = syncCompareRoot(root);
    setMixedKinds(mixed);
    setPicked(
      selected.map((box) => ({
        id: box.value,
        label: box.dataset.label || box.getAttribute("aria-label") || box.value,
        kind: box.dataset.compareKind,
      })),
    );
  }

  return (
    <div
      ref={rootRef}
      data-compare-root
      data-compare-routes={routes ? "true" : undefined}
      onChange={(event) => {
        const root = rootRef.current;
        if (!root) return;
        const target = event.target as HTMLInputElement;
        if (target.dataset.selectAll === "true") {
          root.querySelectorAll<HTMLInputElement>('input[name="ids"]').forEach((box) => {
            box.checked = target.checked;
          });
        }
        refresh();
      }}
    >
      {children}
      {picked.length > 0 ? (
        <div className="fixed inset-x-0 bottom-4 z-40 mx-auto flex w-[min(42rem,calc(100%-2rem))] flex-wrap items-center gap-3 rounded-xl border border-line bg-panel px-3 py-2 shadow-lg">
          {mixedKinds ? <p className="w-full text-xs text-amber">Select only one type (parts, cells, or models) to compare.</p> : null}
          <div className="flex min-w-0 flex-1 flex-wrap gap-1">
            {picked.map((row) => (
              <span
                key={row.id}
                className="inline-flex max-w-[14rem] items-center gap-0.5 rounded-full border border-line bg-paper pl-2 pr-0.5 text-xs"
              >
                <span className="truncate">{row.label}</span>
                <button
                  type="button"
                  className="rounded-full p-0.5 text-muted hover:bg-paper hover:text-ink"
                  aria-label={`Remove ${row.label}`}
                  onClick={() => {
                    const root = rootRef.current;
                    if (!root) return;
                    removeOne(root, row.id);
                    refresh();
                  }}
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
          <button
            type="button"
            className="text-xs text-muted"
            onClick={() => {
              const root = rootRef.current;
              if (!root) return;
              root.querySelectorAll<HTMLInputElement>('input[name="ids"], input[data-select-all="true"]').forEach((box) => {
                box.checked = false;
              });
              refresh();
            }}
          >
            Clear
          </button>
          <button
            type="button"
            className={buttonClass.quiet}
            disabled={picked.length < 2 || mixedKinds}
            onClick={() => {
              const root = rootRef.current;
              if (root) navigateCompare(root, action, routes);
            }}
          >
            <Columns2 className="h-4 w-4" />
            Compare selected
          </button>
        </div>
      ) : null}
    </div>
  );
}

export function ClickRows({ children }: { children: ReactNode }) {
  return (
    <div
      onClick={(event) => {
        const target = event.target as HTMLElement;
        if (target.closest("a, button, input, label, select, textarea")) return;
        const row = target.closest("tr[data-href]");
        const href = row?.getAttribute("data-href");
        if (href) window.location.assign(href);
      }}
    >
      {children}
    </div>
  );
}

export function DiffTable({
  columns,
  rows,
}: {
  columns: { id: string; name: string; href: string }[];
  rows: { label: string; values: string[]; numeric?: boolean }[];
}) {
  const [onlyDiff, setOnlyDiff] = useState(false);
  const visible = rows.filter((row) => !onlyDiff || new Set(row.values).size > 1);
  return (
    <div className="grid gap-3">
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={onlyDiff} onChange={(event) => setOnlyDiff(event.target.checked)} />
        Only differences
      </label>
      <div className="overflow-hidden rounded-lg border border-line bg-panel">
        <div className="max-md:overflow-x-auto">
          <table className="w-full min-w-[40rem] border-collapse text-sm">
            <thead className="bg-paper text-left text-xs text-muted">
              <tr>
                <th className="sticky left-0 z-10 bg-paper px-3 py-2">Property</th>
                {columns.map((column) => (
                  <th key={column.id} className="px-3 py-2">
                    <a href={column.href} className="text-accent">{column.name}</a>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {visible.map((row) => {
                const numbers = row.numeric ? row.values.map((value) => Number(String(value).split(" ")[0])) : [];
                const finite = numbers.filter((value) => Number.isFinite(value));
                const min = finite.length ? Math.min(...finite) : null;
                const max = finite.length ? Math.max(...finite) : null;
                const differs = new Set(row.values).size > 1;
                return (
                  <tr key={row.label} className={`border-t border-line ${differs ? "diff-row" : ""}`}>
                    <td className="sticky left-0 bg-panel px-3 py-2 font-medium text-muted">{row.label}</td>
                    {row.values.map((value, index) => {
                      const numeric = numbers[index];
                      const mark = row.numeric && differs && Number.isFinite(numeric) && (numeric === min || numeric === max);
                      return (
                        <td key={columns[index]!.id} className={`px-3 py-2 font-mono text-xs ${mark ? "font-semibold text-ink" : ""}`}>
                          {value}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function useDirtyForm() {
  const [dirty, setDirty] = useState(false);
  useEffect(() => {
    if (!dirty) return;
    function onLeave(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = "";
    }
    window.addEventListener("beforeunload", onLeave);
    return () => window.removeEventListener("beforeunload", onLeave);
  }, [dirty]);
  return { dirty, mark: () => setDirty(true) };
}