"use client";

import { useState, type ReactNode } from "react";

export function Expandable({
  initiallyOpen = false,
  closedLabel = "Edit",
  openLabel = "Close",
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
    <div>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="flex w-full cursor-pointer items-center gap-3 px-3 py-2 text-left"
      >
        <span className="min-w-0 flex-1">{summary}</span>
        <span className="text-xs text-muted">{open ? openLabel : closedLabel}</span>
      </button>
      {open ? <div className="grid gap-3 border-t border-line px-3 py-3">{children}</div> : null}
    </div>
  );
}
