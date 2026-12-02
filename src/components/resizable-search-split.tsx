"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { SearchAsideLayoutProvider } from "@/components/search-aside-compact";

const MIN_WIDTH = 240;
const MAX_WIDTH_CAP = 1400;
const MAX_WIDTH_FRACTION = 0.78;
const DEFAULT_WIDTH = 352;
const STORAGE_KEY = "veltrium-search-sidebar-px";

function maxSidebarWidth(root: HTMLElement) {
  const total = root.getBoundingClientRect().width;
  if (total < MIN_WIDTH * 3) return MAX_WIDTH_CAP;
  return Math.min(MAX_WIDTH_CAP, Math.floor(total * MAX_WIDTH_FRACTION));
}

export function ResizableSearchSplit({ sidebar, children }: { sidebar: ReactNode; children: ReactNode }) {
  const [width, setWidth] = useState(DEFAULT_WIDTH);
  const [dragging, setDragging] = useState(false);
  const splitRef = useRef<HTMLDivElement>(null);
  const widthRef = useRef(width);
  widthRef.current = width;

  useEffect(() => {
    const root = splitRef.current;
    if (!root) return;
    const max = maxSidebarWidth(root);
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return;
    const parsed = Number(stored);
    if (Number.isFinite(parsed)) setWidth(Math.min(max, Math.max(MIN_WIDTH, parsed)));
  }, []);

  useEffect(() => {
    if (!dragging) return;
    function onMove(event: PointerEvent) {
      const root = splitRef.current;
      if (!root) return;
      const left = root.getBoundingClientRect().left;
      const max = maxSidebarWidth(root);
      setWidth(Math.min(max, Math.max(MIN_WIDTH, event.clientX - left)));
    }
    function onUp() {
      setDragging(false);
      localStorage.setItem(STORAGE_KEY, String(widthRef.current));
    }
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
  }, [dragging]);

  return (
    <>
      <div className="grid gap-4 xl:hidden">
        {sidebar}
        {children}
      </div>
      <div
        ref={splitRef}
        className={`hidden w-full min-w-0 items-start gap-0 xl:flex ${dragging ? "select-none" : ""}`}
      >
        <SearchAsideLayoutProvider width={width}>
          <div className="min-w-0 shrink-0 self-start overflow-x-hidden" style={{ width }}>
            {sidebar}
          </div>
        </SearchAsideLayoutProvider>
        <div
          role="separator"
          aria-orientation="vertical"
          aria-label="Resize search panel"
          onPointerDown={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          className={`mx-1 w-2 shrink-0 self-stretch rounded-full transition hover:bg-accent/20 ${
            dragging ? "bg-accent/25 cursor-col-resize" : "cursor-col-resize bg-line/40"
          }`}
        />
        <div className="min-w-0 flex-1 overflow-hidden pb-1">{children}</div>
      </div>
    </>
  );
}