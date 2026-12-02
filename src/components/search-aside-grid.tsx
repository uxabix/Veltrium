"use client";

import type { ReactNode } from "react";
import { searchAsideGridCols, useSearchAsideSidebarWidth } from "@/components/search-aside-compact";

/** Multi-column grids that should follow sidebar width, not viewport breakpoints. */
export function SearchAsideGrid({ children, cols = 2 }: { children: ReactNode; cols?: 2 | 3 | 4 }) {
  const sidebarWidth = useSearchAsideSidebarWidth();
  return <div className={`grid gap-1 ${searchAsideGridCols(sidebarWidth, cols)}`}>{children}</div>;
}