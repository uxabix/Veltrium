"use client";

import { useId, useRef, useState } from "react";
import Link from "next/link";
import type { PackageRefData } from "@/server/packages";

export function PackageRefLink({
  data,
  className = "",
}: {
  data: PackageRefData;
  className?: string;
}) {
  const packageRef = data;
  const tooltipId = useId();
  const [open, setOpen] = useState(false);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const show = () => {
    if (hideTimer.current) clearTimeout(hideTimer.current);
    setOpen(true);
  };
  const hide = () => {
    hideTimer.current = setTimeout(() => setOpen(false), 150);
  };

  const kindLabel = packageRef.kind === "battery" ? "Cell format" : "Package";

  return (
    <span className="relative inline" onMouseEnter={show} onMouseLeave={hide} onFocus={show} onBlur={hide}>
      <Link
        href={packageRef.href}
        className={`text-accent underline decoration-accent/50 underline-offset-2 hover:decoration-accent ${className}`}
        aria-describedby={open ? tooltipId : undefined}
      >
        {packageRef.name}
      </Link>
      {open ? (
        <span
          id={tooltipId}
          role="tooltip"
          className="absolute bottom-full left-0 z-50 mb-1.5 block w-72 rounded-md border border-line bg-panel p-3 text-left text-xs font-normal normal-case shadow-md"
          onMouseEnter={show}
          onMouseLeave={hide}
        >
          <span className="mb-2 block text-[10px] font-semibold uppercase tracking-wide text-muted">{kindLabel}</span>
          {packageRef.imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={packageRef.imageUrl}
              alt={packageRef.imageCaption || packageRef.name}
              className="mb-2 h-28 w-full border border-line bg-well object-contain p-1"
            />
          ) : (
            <span className="mb-2 flex h-28 items-center justify-center border border-dashed border-line text-muted">No reference image</span>
          )}
          <span className="block font-medium text-ink">{packageRef.name}</span>
          {packageRef.dimensions ? <span className="mt-1 block text-muted">Size: {packageRef.dimensions}</span> : null}
          {packageRef.notes ? <span className="mt-1 line-clamp-4 whitespace-pre-wrap text-muted">{packageRef.notes}</span> : null}
          <span className="mt-2 block text-[10px] text-muted">Click the link for the full package page</span>
        </span>
      ) : null}
    </span>
  );
}