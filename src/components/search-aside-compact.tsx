"use client";

import { createContext, useContext, type ReactNode } from "react";

type LayoutContext = { sidebarWidth: number | null };

const SearchAsideLayoutContext = createContext<LayoutContext>({ sidebarWidth: null });

/** Wrap the resizable search column; pass its pixel width so grids follow the panel, not the viewport. */
export function SearchAsideLayoutProvider({ width, children }: { width: number; children: ReactNode }) {
  return <SearchAsideLayoutContext.Provider value={{ sidebarWidth: width }}>{children}</SearchAsideLayoutContext.Provider>;
}

export function useSearchAsideSidebarWidth(): number | null {
  return useContext(SearchAsideLayoutContext).sidebarWidth;
}

export function searchAsideGridCols(width: number | null, maxCols: 2 | 3 | 4): string {
  if (width == null) {
    return maxCols === 4
      ? "sm:grid-cols-3 xl:grid-cols-4"
      : maxCols === 3
        ? "sm:grid-cols-2 xl:grid-cols-3"
        : "sm:grid-cols-2";
  }
  if (width < 300) return "grid-cols-1";
  if (maxCols === 2) return width >= 340 ? "grid-cols-2" : "grid-cols-1";
  if (maxCols === 3) {
    if (width < 380) return "grid-cols-1";
    if (width < 520) return "grid-cols-2";
    return "grid-cols-3";
  }
  if (width < 360) return "grid-cols-1";
  if (width < 500) return "grid-cols-2";
  if (width < 640) return "grid-cols-3";
  return "grid-cols-4";
}