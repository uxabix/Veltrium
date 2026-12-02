"use client";

import { createContext, useContext } from "react";

const ResultTableLayoutContext = createContext({ wideLayout: true });

export function ResultTableLayoutProvider({ wideLayout, children }: { wideLayout: boolean; children: React.ReactNode }) {
  return <ResultTableLayoutContext.Provider value={{ wideLayout }}>{children}</ResultTableLayoutContext.Provider>;
}

export function useResultTableLayout() {
  return useContext(ResultTableLayoutContext);
}