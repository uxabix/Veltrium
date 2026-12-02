"use client";

import Link from "next/link";
import { X } from "lucide-react";

export function HideColumnButton({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      className="inline-flex shrink-0 rounded p-0.5 text-muted opacity-0 transition hover:bg-paper hover:text-ink focus-visible:opacity-100 group-hover/col:opacity-100 group-focus-within/col:opacity-100"
      aria-label={`Hide ${label} column`}
      title={`Hide ${label}`}
      onClick={(event) => event.stopPropagation()}
    >
      <X className="h-3 w-3" />
    </Link>
  );
}