"use client";

import { useState } from "react";
import { ImageIcon } from "lucide-react";

export function Thumb({ src, alt, className }: { src?: string | null; alt: string; className?: string }) {
  const [failed, setFailed] = useState(false);
  const box = className ?? "h-10 w-10";
  if (!src || failed) {
    return (
      <span className={`inline-flex shrink-0 items-center justify-center rounded-md border border-dashed border-line text-muted ${box}`}>
        <ImageIcon className="h-4 w-4" />
      </span>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt} onError={() => setFailed(true)} className={`shrink-0 rounded-md border border-line bg-panel object-contain ${box}`} />
  );
}
