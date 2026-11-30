"use client";

import { useState, type ReactNode } from "react";
import { ChevronRight } from "lucide-react";

export function Expandable({
  initiallyOpen = false,
  closedLabel = "Edit",
  summary,
  children,
}: {
  initiallyOpen?: boolean;
  closedLabel?: string;
  openLabel?: string;
  summary: ReactNode;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(initiallyOpen);
  return (
    <div className="rounded-lg border border-line bg-panel">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="flex w-full items-center gap-3 px-3 py-2 text-left"
      >
        <ChevronRight className={`h-4 w-4 shrink-0 text-muted transition ${open ? "rotate-90" : ""}`} />
        <span className="min-w-0 flex-1">{summary}</span>
        <span className="text-xs text-muted">{closedLabel}</span>
      </button>
      {open ? <div className="grid gap-3 border-t border-line px-3 py-3">{children}</div> : null}
    </div>
  );
}
