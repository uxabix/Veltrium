"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Columns2, GripVertical, X } from "lucide-react";
import { buttonClass } from "@/components/styles";
import {
  loadComparePicks,
  mixedCompareKinds,
  saveComparePicks,
  type ComparePick,
} from "@/lib/compare-selection";
import { EntityHoverLayer } from "@/components/entity-hover-layer";

type PickedRow = ComparePick;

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
  root.querySelectorAll<HTMLInputElement>('input[data-select-all="true"]').forEach((all) => {
    const pane = all.closest("[data-result-pane]");
    const scope = pane ?? root;
    const pageBoxes = [...scope.querySelectorAll<HTMLInputElement>('input[name="ids"]')];
    all.checked = pageBoxes.length > 0 && pageBoxes.every((box) => box.checked);
  });

  return { selected, kinds, mixed };
}

function removeOne(root: HTMLElement, id: string) {
  const box = [...root.querySelectorAll<HTMLInputElement>('input[name="ids"]')].find((item) => item.value === id);
  if (box) box.checked = false;
}

function pickFromInput(box: HTMLInputElement): PickedRow {
  return {
    id: box.value,
    label: box.dataset.label || box.getAttribute("aria-label") || box.value,
    kind: box.dataset.compareKind,
  };
}

function gatherPicks(root: HTMLElement, remembered: PickedRow[]): PickedRow[] {
  const onPageIds = new Set<string>();
  const onPageChecked: PickedRow[] = [];
  root.querySelectorAll<HTMLInputElement>('input[name="ids"]').forEach((box) => {
    onPageIds.add(box.value);
    if (box.checked) onPageChecked.push(pickFromInput(box));
  });
  const offPage = remembered.filter((pick) => !onPageIds.has(pick.id));
  const byId = new Map<string, PickedRow>();
  for (const pick of [...offPage, ...onPageChecked]) byId.set(pick.id, pick);
  return [...byId.values()];
}

function applyPicksToDom(root: HTMLElement, picks: PickedRow[]) {
  const selected = new Set(picks.map((pick) => pick.id));
  root.querySelectorAll<HTMLInputElement>('input[name="ids"]').forEach((box) => {
    box.checked = selected.has(box.value);
  });
}

function navigateCompare(picks: PickedRow[], action: string, routes?: Record<string, string>) {
  if (picks.length < 2) return;
  const ids = [...new Set(picks.map((pick) => pick.id))].join(",");
  if (routes) {
    const kinds = new Set(picks.map((pick) => pick.kind).filter(Boolean));
    if (kinds.size !== 1) return;
    const kind = kinds.values().next().value as string;
    const target = routes[kind] ?? action;
    window.location.assign(`${target}?ids=${ids}`);
    return;
  }
  window.location.assign(`${action}?ids=${ids}`);
}

const COMPARE_DOCK_KEY = "veltrium-compare-dock";

type DockPoint = { x: number; y: number };

function loadDockPoint(): DockPoint | null {
  try {
    const raw = localStorage.getItem(COMPARE_DOCK_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as DockPoint;
    if (typeof parsed.x === "number" && typeof parsed.y === "number") return parsed;
  } catch {
    /* ignore */
  }
  return null;
}

function defaultDockPoint(bar: HTMLElement): DockPoint {
  const rect = bar.getBoundingClientRect();
  const margin = 16;
  const x = Math.max(margin, (window.innerWidth - rect.width) / 2);
  const y = Math.max(margin, window.innerHeight - rect.height - margin);
  return { x, y };
}

function clampDockPoint(point: DockPoint, bar: HTMLElement): DockPoint {
  const rect = bar.getBoundingClientRect();
  const margin = 8;
  const maxX = Math.max(margin, window.innerWidth - rect.width - margin);
  const maxY = Math.max(margin, window.innerHeight - rect.height - margin);
  return {
    x: Math.min(maxX, Math.max(margin, point.x)),
    y: Math.min(maxY, Math.max(margin, point.y)),
  };
}

function CompareSelectionBar({ children }: { children: ReactNode }) {
  const barRef = useRef<HTMLDivElement>(null);
  const [point, setPoint] = useState<DockPoint | null>(null);
  const pointRef = useRef(point);
  pointRef.current = point;

  useEffect(() => {
    const bar = barRef.current;
    if (!bar) return;
    const stored = loadDockPoint();
    const next = stored ? clampDockPoint(stored, bar) : defaultDockPoint(bar);
    setPoint(next);
    function onResize() {
      const el = barRef.current;
      if (!el || pointRef.current == null) return;
      setPoint(clampDockPoint(pointRef.current, el));
    }
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  function startDrag(event: React.PointerEvent) {
    event.preventDefault();
    const bar = barRef.current;
    if (!bar) return;
    const origin = pointRef.current ?? defaultDockPoint(bar);
    const startX = event.clientX;
    const startY = event.clientY;
    const base = { ...origin };

    function move(e: PointerEvent) {
      const el = barRef.current;
      if (!el) return;
      const next = clampDockPoint(
        { x: base.x + (e.clientX - startX), y: base.y + (e.clientY - startY) },
        el,
      );
      setPoint(next);
    }
    function up() {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      const el = barRef.current;
      if (el && pointRef.current) {
        try {
          localStorage.setItem(COMPARE_DOCK_KEY, JSON.stringify(pointRef.current));
        } catch {
          /* ignore */
        }
      }
    }
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  }

  const positioned = point != null;

  return (
    <div
      ref={barRef}
      className={`fixed z-40 flex w-[min(42rem,calc(100vw-2rem))] max-w-[calc(100vw-2rem)] items-start gap-2 rounded-xl border border-line bg-panel py-2 pl-1 pr-3 shadow-lg ${
        positioned ? "" : "inset-x-0 bottom-4 mx-auto"
      }`}
      style={positioned ? { left: point.x, top: point.y } : undefined}
    >
      <button
        type="button"
        className="mt-0.5 shrink-0 cursor-grab touch-none rounded p-1 text-muted hover:bg-paper hover:text-ink active:cursor-grabbing"
        aria-label="Drag selection bar"
        onPointerDown={startDrag}
      >
        <GripVertical className="h-4 w-4" />
      </button>
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-3">{children}</div>
    </div>
  );
}

export function ComparePicker({
  action,
  children,
  routes,
  scope,
}: {
  action: string;
  children: ReactNode;
  /** Persists selection across navigation (default: compare action path). */
  scope?: string;
  /** When set, routes compare by `data-compare-kind` on each checkbox (e.g. part → catalog, cell → batteries). */
  routes?: Record<string, string>;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const compareScope = scope ?? action;
  const [picked, setPicked] = useState<PickedRow[]>([]);
  const [mixedKinds, setMixedKinds] = useState(false);
  const pickedRef = useRef(picked);
  pickedRef.current = picked;
  const hydratingRef = useRef(false);

  function commit(next: PickedRow[]) {
    saveComparePicks(compareScope, next);
    setPicked(next);
    setMixedKinds(mixedCompareKinds(next, Boolean(routes)));
    const root = rootRef.current;
    if (root) syncCompareRoot(root);
  }

  function refresh() {
    const root = rootRef.current;
    if (!root) return;
    commit(gatherPicks(root, pickedRef.current));
  }

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    function reapply() {
      const remembered = pickedRef.current.length > 0 ? pickedRef.current : loadComparePicks(compareScope);
      hydratingRef.current = true;
      applyPicksToDom(root, remembered);
      hydratingRef.current = false;
      commit(gatherPicks(root, remembered));
    }

    reapply();
    let frame = 0;
    const observer = new MutationObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => reapply());
    });
    observer.observe(root, { childList: true, subtree: true });
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- scope + subtree hydration
  }, [compareScope]);

  return (
    <div
      ref={rootRef}
      data-compare-root
      data-compare-routes={routes ? "true" : undefined}
      onChange={(event) => {
        if (hydratingRef.current) return;
        const root = rootRef.current;
        if (!root) return;
        const target = event.target as HTMLInputElement;
        if (target.dataset.selectAll === "true") {
          const pane = target.closest("[data-result-pane]");
          const scope = pane ?? root;
          scope.querySelectorAll<HTMLInputElement>('input[name="ids"]').forEach((box) => {
            box.checked = target.checked;
          });
        }
        refresh();
      }}
    >
      {children}
      <EntityHoverLayer rootRef={rootRef} />
      {picked.length > 0 ? (
        <CompareSelectionBar>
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
                    if (root) removeOne(root, row.id);
                    commit(pickedRef.current.filter((pick) => pick.id !== row.id));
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
              if (root) {
                root.querySelectorAll<HTMLInputElement>('input[name="ids"], input[data-select-all="true"]').forEach((box) => {
                  box.checked = false;
                });
              }
              commit([]);
            }}
          >
            Clear
          </button>
          <button
            type="button"
            className={buttonClass.quiet}
            disabled={picked.length < 2 || mixedKinds}
            onClick={() => {
              navigateCompare(pickedRef.current, action, routes);
            }}
          >
            <Columns2 className="h-4 w-4" />
            Compare selected
          </button>
        </CompareSelectionBar>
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