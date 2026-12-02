"use client";

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { COLUMN_RESIZE_HINT } from "@/components/resize-handle-hint";
import { useResultTableLayout } from "@/components/result-table-layout";
import {
  emitColumnWidths,
  newResizeSource,
  subscribeColumnWidthReset,
  subscribeColumnWidths,
} from "@/lib/resize-sync";

const STORAGE_PREFIX = "veltrium-table-cols:";
const MIN_WIDTH = 52;
const SELECT_COLUMN_WIDTH = 40;
const MIN_COLUMN_WITH_HIDE = 112;
const MIN_PART_COLUMN = 168;
const MIN_GENERIC_COLUMN = 96;
const STACK_LAYOUT_MAX_WIDTH = 767;

function storageKey(tableId: string) {
  return STORAGE_PREFIX + tableId;
}

function headerIsSelectColumn(th: HTMLTableCellElement | undefined) {
  if (!th) return false;
  return th.querySelector('input[data-select-all="true"]') != null || th.classList.contains("w-8");
}

function applyColumnMins(widths: number[], headers: HTMLTableCellElement[]) {
  return applyLayoutMins(widths, headers);
}

function defaultWidths(headers: HTMLTableCellElement[], totalWidth: number): number[] {
  const count = headers.length;
  if (count === 0) return [];
  const mins = headers.map((_, index) => layoutMinWidthForIndex(headers, index));
  const minSum = mins.reduce((a, b) => a + b, 0);
  if (minSum <= 0) return mins;
  if (minSum >= totalWidth) return [...mins];
  const extra = totalWidth - minSum;
  return mins.map((min) => min + Math.floor((extra * min) / minSum));
}

function storedWidthsValid(parsed: number[], count: number, headers: HTMLTableCellElement[]) {
  if (parsed.length !== count) return false;
  return parsed.every((n, index) => {
    if (typeof n !== "number") return false;
    return n >= resizeMinWidthForIndex(headers, index);
  });
}

function loadWidths(
  tableId: string,
  headers: HTMLTableCellElement[],
  totalWidth: number,
  wideLayout: boolean,
): number[] {
  const count = headers.length;
  if (wideLayout) return defaultWidths(headers, totalWidth);
  try {
    const raw = localStorage.getItem(storageKey(tableId));
    if (raw) {
      const parsed = JSON.parse(raw) as number[];
      if (storedWidthsValid(parsed, count, headers)) return applyColumnMins(parsed, headers);
    }
  } catch {
    /* ignore */
  }
  return defaultWidths(headers, totalWidth);
}

function headerHasHideControl(th: HTMLTableCellElement | undefined) {
  if (!th) return false;
  return th.querySelector('[aria-label^="Hide "]') != null;
}

/** Defaults and first layout — enough room for labels and hide controls before horizontal scroll. */
function layoutMinWidthForIndex(headers: HTMLTableCellElement[], index: number) {
  if (index === 0 && headerIsSelectColumn(headers[0])) return SELECT_COLUMN_WIDTH;
  const th = headers[index];
  const raw = th?.dataset.colMin;
  if (raw) {
    const parsed = Number(raw);
    if (Number.isFinite(parsed) && parsed > 0) return Math.round(parsed);
  }
  if (index === 1 && headerIsSelectColumn(headers[0])) return MIN_PART_COLUMN;
  if (headerHasHideControl(th)) return MIN_COLUMN_WITH_HIDE;
  return MIN_GENERIC_COLUMN;
}

function resizeMinWidthForIndex(headers: HTMLTableCellElement[], index: number) {
  if (index === 0 && headerIsSelectColumn(headers[0])) return SELECT_COLUMN_WIDTH;
  const raw = headers[index]?.dataset.colMin;
  if (raw) {
    const parsed = Number(raw);
    if (Number.isFinite(parsed) && parsed > 0) return Math.round(parsed);
  }
  return MIN_WIDTH;
}

function applyLayoutMins(widths: number[], headers: HTMLTableCellElement[]) {
  return widths.map((width, index) => Math.max(width, layoutMinWidthForIndex(headers, index)));
}

function widthsFromHeaderMeasure(widths: number[], headers: HTMLTableCellElement[]) {
  return widths.map((width, index) => {
    const th = headers[index];
    if (!th) return width;
    return Math.max(width, layoutMinWidthForIndex(headers, index), th.scrollWidth);
  });
}

function applyColStyles(
  table: HTMLTableElement,
  colgroup: HTMLTableColElement,
  widths: number[],
  container: number,
) {
  const sum = widths.reduce((a, b) => a + b, 0) || container;
  colgroup.replaceChildren(
    ...widths.map((w) => {
      const col = document.createElement("col");
      col.style.width = `${w}px`;
      return col;
    }),
  );
  table.style.minWidth = `${sum}px`;
  table.style.width = sum > container ? `${sum}px` : "100%";
  table.style.maxWidth = "none";
  table.style.tableLayout = "fixed";
}

function cellPlainText(td: HTMLTableCellElement) {
  const fromAttr = td.getAttribute("data-full");
  if (fromAttr) return fromAttr;
  return td.innerText.replace(/\s+/g, " ").trim();
}

function cellOverflows(td: HTMLTableCellElement) {
  return td.scrollWidth > td.clientWidth + 1 || td.scrollHeight > td.clientHeight + 1;
}

function headerLabel(th: HTMLTableCellElement) {
  const fromAttr =
    th.getAttribute("data-col-label") ?? th.querySelector("[data-col-label]")?.getAttribute("data-col-label");
  if (fromAttr) return fromAttr;
  return th.innerText.replace(/\s+/g, " ").trim();
}

function headerOverflows(th: HTMLTableCellElement) {
  return th.scrollWidth > th.clientWidth + 1;
}

function attachHeaderTitles(table: HTMLTableElement) {
  const disposers: (() => void)[] = [];
  table.querySelectorAll<HTMLTableCellElement>("thead th").forEach((th) => {
    function onEnter() {
      if (headerOverflows(th)) th.title = headerLabel(th);
      else th.removeAttribute("title");
    }
    function onLeave() {
      th.removeAttribute("title");
    }
    th.addEventListener("mouseenter", onEnter);
    th.addEventListener("mouseleave", onLeave);
    disposers.push(() => {
      th.removeEventListener("mouseenter", onEnter);
      th.removeEventListener("mouseleave", onLeave);
    });
  });
  return () => disposers.forEach((fn) => fn());
}

function attachCellPresentation(table: HTMLTableElement) {
  const disposers: (() => void)[] = [];
  table.querySelectorAll<HTMLTableCellElement>("tbody td").forEach((td) => {
    td.classList.add("rdt-cell");
    const hasCheckbox = td.querySelector('input[type="checkbox"]');
    const hasForm = td.querySelector("form, input:not([type='checkbox']), select, textarea, button");
    if (hasCheckbox && !td.querySelector(".flex")) {
      return;
    }
    if (hasForm) {
      td.classList.add("rdt-form-cell");
      return;
    }

    td.classList.remove("rdt-clamp");

    const flex = td.querySelector(":scope > .flex");
    if (flex) {
      flex.classList.add("min-w-0");
      const textBlocks = flex.querySelectorAll<HTMLElement>("div:not(:has(img,button,input))");
      textBlocks.forEach((block) => {
        if (block.querySelector("input, button, form")) return;
        block.classList.add("rdt-clamp");
      });
    } else {
      let inner = td.querySelector(":scope > .rdt-inner");
      if (!inner) {
        inner = document.createElement("div");
        inner.className = "rdt-inner min-w-0";
        while (td.firstChild) inner.appendChild(td.firstChild);
        td.appendChild(inner);
      }
      inner.classList.add("rdt-clamp");
    }

    function onEnter() {
      const full = td.getAttribute("data-full");
      if (full) {
        td.title = full;
        return;
      }
      if (cellOverflows(td)) td.title = cellPlainText(td);
      else td.removeAttribute("title");
    }
    function onLeave() {
      td.removeAttribute("title");
    }
    td.addEventListener("mouseenter", onEnter);
    td.addEventListener("mouseleave", onLeave);
    disposers.push(() => {
      td.removeEventListener("mouseenter", onEnter);
      td.removeEventListener("mouseleave", onLeave);
    });
  });
  return () => disposers.forEach((fn) => fn());
}

function saveWidths(tableId: string, widths: number[], wideLayout: boolean) {
  if (wideLayout) {
    try {
      localStorage.removeItem(storageKey(tableId));
    } catch {
      /* ignore */
    }
    return;
  }
  try {
    localStorage.setItem(storageKey(tableId), JSON.stringify(widths));
  } catch {
    /* ignore */
  }
}

export function ResizableDataTable({
  tableId,
  stack = false,
  children,
}: {
  tableId: string;
  stack?: boolean;
  children: ReactNode;
}) {
  const { wideLayout } = useResultTableLayout();
  const wrapRef = useRef<HTMLDivElement>(null);
  const tableRef = useRef<HTMLTableElement>(null);
  const widthsRef = useRef<number[]>([]);
  const sourceId = useRef(newResizeSource());
  const applyColsRef = useRef<() => void>(() => {});
  const draggingRef = useRef(false);
  const wideRef = useRef(wideLayout);
  wideRef.current = wideLayout;
  const [resetTick, setResetTick] = useState(0);

  useEffect(() => {
    return subscribeColumnWidths((detail) => {
      if (detail.tableId !== tableId || detail.source === sourceId.current) return;
      if (detail.widths.length !== widthsRef.current.length) return;
      widthsRef.current = [...detail.widths];
      applyColsRef.current();
      saveWidths(tableId, widthsRef.current, wideRef.current);
    });
  }, [tableId]);

  useEffect(() => {
    return subscribeColumnWidthReset((id) => {
      if (id !== tableId) return;
      try {
        localStorage.removeItem(storageKey(tableId));
      } catch {
        /* ignore */
      }
      setResetTick((tick) => tick + 1);
    });
  }, [tableId]);

  useLayoutEffect(() => {
    const table = tableRef.current;
    const wrap = wrapRef.current;
    if (!table || !wrap) return;

    const headers = [...table.querySelectorAll<HTMLTableCellElement>("thead th")];
    const count = headers.length;
    if (count === 0) return;

    const total = Math.max(wrap.clientWidth, count * MIN_WIDTH);
    widthsRef.current = loadWidths(tableId, headers, total, wideLayout);

    let colgroup = table.querySelector("colgroup");
    if (!colgroup) {
      colgroup = document.createElement("colgroup");
      table.insertBefore(colgroup, table.firstChild);
    }

    function paintCols() {
      const headersNow = [...table!.querySelectorAll<HTMLTableCellElement>("thead th")];
      const container = Math.max(wrap!.clientWidth, 1);

      if (container <= STACK_LAYOUT_MAX_WIDTH) {
        colgroup!.replaceChildren();
        table!.style.tableLayout = "auto";
        table!.style.width = "100%";
        table!.style.maxWidth = "100%";
        table!.style.minWidth = "";
        return;
      }

      applyColStyles(table!, colgroup!, widthsRef.current, container);
    }

    function seedLayoutWidths() {
      const headersNow = [...table!.querySelectorAll<HTMLTableCellElement>("thead th")];
      const container = Math.max(wrap!.clientWidth, 1);
      if (container <= STACK_LAYOUT_MAX_WIDTH) return;

      widthsRef.current = applyLayoutMins(widthsRef.current, headersNow);
      for (let pass = 0; pass < 3; pass++) {
        applyColStyles(table!, colgroup!, widthsRef.current, container);
        void table!.offsetWidth;
        const measured = widthsFromHeaderMeasure(widthsRef.current, headersNow);
        if (!measured.some((width, index) => width !== widthsRef.current[index])) break;
        widthsRef.current = measured;
      }
    }

    function applyCols() {
      paintCols();
    }

    applyColsRef.current = applyCols;
    seedLayoutWidths();
    const detachCells = attachCellPresentation(table);
    const detachHeaders = attachHeaderTitles(table);

    const disposers: (() => void)[] = [];
    headers.forEach((th, index) => {
      if (index >= count - 1) return;
      const prev = th.style.position;
      th.style.position = "relative";

      const handle = document.createElement("div");
      handle.className =
        "group/handle absolute -right-0.5 top-0 z-10 h-full w-2 cursor-col-resize touch-none rounded-sm hover:bg-accent/25 active:bg-accent/35";
      handle.setAttribute("role", "separator");
      handle.setAttribute("aria-orientation", "vertical");
      handle.setAttribute("aria-label", COLUMN_RESIZE_HINT);
      handle.setAttribute("title", COLUMN_RESIZE_HINT);

      const hint = document.createElement("span");
      hint.className =
        "pointer-events-none absolute bottom-full left-1/2 z-30 mb-1.5 hidden w-max max-w-[14rem] -translate-x-1/2 rounded-md border border-line bg-panel px-2 py-1 text-center text-[10px] leading-snug text-muted shadow-sm group-hover/handle:block";
      hint.textContent = COLUMN_RESIZE_HINT;
      handle.appendChild(hint);

      th.appendChild(handle);

      function onPointerDown(event: PointerEvent) {
        event.preventDefault();
        event.stopPropagation();
        draggingRef.current = true;
        const startX = event.clientX;
        const startLeft = widthsRef.current[index]!;
        const startRight = widthsRef.current[index + 1]!;
        let shiftSync = event.shiftKey;
        const headersNow = [...table!.querySelectorAll<HTMLTableCellElement>("thead th")];
        const minLeft = resizeMinWidthForIndex(headersNow, index);
        const minRight = resizeMinWidthForIndex(headersNow, index + 1);

        function onMove(e: PointerEvent) {
          shiftSync = shiftSync || e.shiftKey;
          const delta = e.clientX - startX;
          let left = startLeft + delta;
          let right = startRight - delta;
          if (left < minLeft) {
            right -= minLeft - left;
            left = minLeft;
          }
          if (right < minRight) {
            left -= minRight - right;
            right = minRight;
          }
          widthsRef.current[index] = left;
          widthsRef.current[index + 1] = right;
          paintCols();
          if (shiftSync) {
            emitColumnWidths(tableId, [...widthsRef.current], sourceId.current);
          }
        }
        function onUp(e: PointerEvent) {
          window.removeEventListener("pointermove", onMove);
          window.removeEventListener("pointerup", onUp);
          window.removeEventListener("pointercancel", onUp);
          draggingRef.current = false;
          shiftSync = shiftSync || e.shiftKey;
          saveWidths(tableId, widthsRef.current, wideRef.current);
          if (shiftSync) {
            emitColumnWidths(tableId, [...widthsRef.current], sourceId.current);
          }
        }
        window.addEventListener("pointermove", onMove);
        window.addEventListener("pointerup", onUp);
        window.addEventListener("pointercancel", onUp);
      }

      handle.addEventListener("pointerdown", onPointerDown);
      disposers.push(() => {
        handle.removeEventListener("pointerdown", onPointerDown);
        handle.remove();
        th.style.position = prev;
      });
    });

    const onResize = () => applyCols();
    window.addEventListener("resize", onResize);
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(() => applyCols()) : null;
    ro?.observe(wrap);

    return () => {
      ro?.disconnect();
      window.removeEventListener("resize", onResize);
      detachCells();
      detachHeaders();
      disposers.forEach((fn) => fn());
    };
  }, [tableId, children, wideLayout, resetTick, stack]);

  return (
    <div
      ref={wrapRef}
      className={`resizable-data-table max-w-full overflow-hidden rounded-lg border border-line bg-panel ${stack ? "stack-table" : ""}`}
    >
      <div className="max-w-full min-w-0 overflow-x-auto">
        <table
          ref={tableRef}
          className={`border-collapse text-sm ${stack ? "max-md:w-full max-md:min-w-0" : ""}`}
        >
          {children}
        </table>
      </div>
    </div>
  );
}