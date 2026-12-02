"use client";

import Link from "next/link";
import { Children, Fragment, useEffect, useRef, useState, type ReactNode } from "react";
import { Columns2, RotateCcw, Square, X } from "lucide-react";
import { buttonClass } from "@/components/styles";
import { PANE_RESIZE_HINT, ResizeHandleHint } from "@/components/resize-handle-hint";
import { ResultTableLayoutProvider } from "@/components/result-table-layout";
import { emitColumnWidthReset, emitPaneFlex, newResizeSource, subscribePaneFlex } from "@/lib/resize-sync";

const MIN_FLEX = 0.12;
const STORAGE_PREFIX = "veltrium-result-pane-flex:";

function loadFlex(path: string, count: number): number[] {
  try {
    const raw = localStorage.getItem(STORAGE_PREFIX + path);
    if (!raw) return Array.from({ length: count }, () => 1 / count);
    const parsed = JSON.parse(raw) as number[];
    if (!Array.isArray(parsed) || parsed.length !== count) return Array.from({ length: count }, () => 1 / count);
    const sum = parsed.reduce((a, b) => a + b, 0);
    if (sum <= 0) return Array.from({ length: count }, () => 1 / count);
    return parsed.map((v) => v / sum);
  } catch {
    return Array.from({ length: count }, () => 1 / count);
  }
}

function PaneResizeHandle({ onDrag }: { onDrag: (deltaPx: number, shiftKey: boolean) => void }) {
  return (
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label={PANE_RESIZE_HINT}
      title={PANE_RESIZE_HINT}
      onPointerDown={(event) => {
        event.preventDefault();
        let lastX = event.clientX;
        let shiftSync = event.shiftKey;
        function move(e: PointerEvent) {
          shiftSync = shiftSync || e.shiftKey;
          const delta = e.clientX - lastX;
          lastX = e.clientX;
          onDrag(delta, shiftSync);
        }
        function up() {
          window.removeEventListener("pointermove", move);
          window.removeEventListener("pointerup", up);
          window.removeEventListener("pointercancel", up);
        }
        window.addEventListener("pointermove", move);
        window.addEventListener("pointerup", up);
        window.addEventListener("pointercancel", up);
      }}
      className="group/handle relative mx-0.5 w-2 shrink-0 cursor-col-resize self-stretch rounded-full bg-line/40 transition hover:bg-accent/20"
    >
      <ResizeHandleHint text={PANE_RESIZE_HINT} />
    </div>
  );
}

export function ResultPanesShell({
  path,
  tableId,
  paneCount,
  addHref,
  collapseHref,
  closeHrefs,
  children,
}: {
  path: string;
  tableId: string;
  paneCount: number;
  addHref: string | null;
  collapseHref: string | null;
  closeHrefs: (string | null)[];
  children: ReactNode;
}) {
  const panes = Children.toArray(children);
  const count = Math.min(Math.max(1, paneCount), panes.length, 4);
  const wideLayout = count === 1;
  const [flex, setFlex] = useState<number[]>(() => Array.from({ length: count }, () => 1 / count));
  const [dragging, setDragging] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const flexRef = useRef(flex);
  flexRef.current = flex;
  const sourceId = useRef(newResizeSource());
  const multiKey = `veltrium-multi:${path}`;

  useEffect(() => {
    if (count > 1) {
      try {
        sessionStorage.setItem(multiKey, "1");
      } catch {
        /* ignore */
      }
      setFlex(loadFlex(path, count));
      return;
    }
    try {
      localStorage.removeItem(STORAGE_PREFIX + path);
    } catch {
      /* ignore */
    }
    try {
      if (sessionStorage.getItem(multiKey)) {
        sessionStorage.removeItem(multiKey);
        emitColumnWidthReset(tableId);
      }
    } catch {
      /* ignore */
    }
  }, [path, count, tableId, multiKey]);

  useEffect(() => {
    return subscribePaneFlex((detail) => {
      if (detail.path !== path || detail.source === sourceId.current) return;
      if (detail.flex.length !== count) return;
      setFlex(detail.flex);
      try {
        localStorage.setItem(STORAGE_PREFIX + path, JSON.stringify(detail.flex));
      } catch {
        /* ignore */
      }
    });
  }, [path, count]);

  function persist(next: number[], broadcast: boolean) {
    setFlex(next);
    try {
      localStorage.setItem(STORAGE_PREFIX + path, JSON.stringify(next));
    } catch {
      /* ignore */
    }
    if (broadcast) emitPaneFlex(path, next, sourceId.current);
  }

  function resetPaneSizes() {
    const equal = Array.from({ length: count }, () => 1 / count);
    try {
      localStorage.removeItem(STORAGE_PREFIX + path);
    } catch {
      /* ignore */
    }
    persist(equal, true);
  }

  function resizeAt(index: number, deltaPx: number, shiftSync: boolean) {
    if (deltaPx === 0) return;
    const root = rootRef.current;
    if (!root || index < 0 || index >= count - 1) return;
    const total = root.getBoundingClientRect().width;
    if (total <= 0) return;
    const delta = deltaPx / total;
    const current = [...flexRef.current];

    function applyPair(pairIndex: number) {
      let left = current[pairIndex]! + delta;
      let right = current[pairIndex + 1]! - delta;
      if (left < MIN_FLEX) {
        right -= MIN_FLEX - left;
        left = MIN_FLEX;
      }
      if (right < MIN_FLEX) {
        left -= MIN_FLEX - right;
        right = MIN_FLEX;
      }
      current[pairIndex] = left;
      current[pairIndex + 1] = right;
    }

    if (shiftSync && count > 2) {
      for (let pairIndex = 0; pairIndex < count - 1; pairIndex++) applyPair(pairIndex);
    } else {
      applyPair(index);
    }
    persist(current, shiftSync);
  }

  const resetColumns = () => emitColumnWidthReset(tableId);

  const toolbar = (
    <div className="flex flex-wrap items-center gap-2">
      {addHref ? (
        <Link href={addHref} className={`${buttonClass.quiet} text-xs`} title="Add another results pane">
          <Columns2 className="h-3.5 w-3.5" />
          Split
        </Link>
      ) : (
        <span className={`${buttonClass.quiet} pointer-events-none text-xs opacity-50`} title="At most four panes">
          <Columns2 className="h-3.5 w-3.5" />
          Split
        </span>
      )}
      {collapseHref ? (
        <Link href={collapseHref} className={`${buttonClass.quiet} text-xs`} title="Keep one pane">
          <Square className="h-3.5 w-3.5" />
          Single pane
        </Link>
      ) : null}
      <button type="button" className={`${buttonClass.quiet} text-xs`} onClick={resetColumns} title="Equal default column widths">
        <RotateCcw className="h-3.5 w-3.5" />
        Reset columns
      </button>
      {count > 1 ? (
        <button type="button" className={`${buttonClass.quiet} text-xs`} onClick={resetPaneSizes} title="Equal width for each pane">
          <RotateCcw className="h-3.5 w-3.5" />
          Reset pane sizes
        </button>
      ) : null}
      {count > 1 ? <span className="text-xs text-muted">{count} panes · shared selection for compare</span> : null}
    </div>
  );

  const body = wideLayout ? (
    <div className="grid min-w-0 gap-2">
      <div data-result-pane className="min-w-0 w-full">
        {panes[0]}
      </div>
    </div>
  ) : (
    <div
      ref={rootRef}
      className={`flex min-h-[12rem] w-full min-w-0 items-stretch ${dragging ? "select-none" : ""}`}
      onPointerDown={() => setDragging(true)}
      onPointerUp={() => setDragging(false)}
      onPointerCancel={() => setDragging(false)}
    >
      {panes.slice(0, count).map((pane, index) => (
        <Fragment key={index}>
          <div
            className="flex min-w-0 shrink-0 flex-col gap-1 rounded-lg border border-line bg-panel p-2"
            style={{ flex: `${flex[index] ?? 1 / count} 1 0%` }}
          >
            <div className="flex items-center justify-between gap-2 border-b border-line pb-1">
              <span className="text-xs font-medium text-muted">Pane {index + 1}</span>
              {closeHrefs[index] ? (
                <Link
                  href={closeHrefs[index]!}
                  className="inline-flex items-center gap-0.5 rounded px-1 py-0.5 text-xs text-muted hover:bg-paper hover:text-ink"
                  title={`Close pane ${index + 1}`}
                >
                  <X className="h-3 w-3" />
                  Close
                </Link>
              ) : null}
            </div>
            <div data-result-pane className="min-h-0 min-w-0 flex-1 overflow-x-auto overflow-y-auto">
              {pane}
            </div>
          </div>
          {index < count - 1 ? (
            <PaneResizeHandle
              onDrag={(delta, shiftKey) => {
                setDragging(true);
                resizeAt(index, delta, shiftKey);
              }}
            />
          ) : null}
        </Fragment>
      ))}
    </div>
  );

  return (
    <ResultTableLayoutProvider wideLayout={wideLayout}>
      <div className="grid min-w-0 gap-2">
        {toolbar}
        {body}
      </div>
    </ResultTableLayoutProvider>
  );
}