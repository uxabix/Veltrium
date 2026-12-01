"use client";

import { useState, type ReactNode } from "react";

export function CopyableUrl({
  value,
  children,
  className = "",
  copiedMessage = "Copied to clipboard",
}: {
  value: string;
  children: ReactNode;
  className?: string;
  copiedMessage?: string;
}) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      title={value}
      aria-label={copied ? copiedMessage : `Copy URL: ${value}`}
      className={`min-w-0 truncate text-left hover:text-ink ${className}`}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          setCopied(true);
          window.setTimeout(() => setCopied(false), 1500);
        } catch {
          /* clipboard denied — title still exposes the URL */
        }
      }}
    >
      <span aria-live="polite">{copied ? copiedMessage : children}</span>
    </button>
  );
}