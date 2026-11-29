"use client";

import { useFormStatus } from "react-dom";

export function SubmitButton({
  children,
  tone = "primary",
  name,
  value,
}: {
  children: string;
  tone?: "primary" | "danger" | "quiet";
  name?: string;
  value?: string;
}) {
  const { pending } = useFormStatus();
  const toneClass =
    tone === "danger"
      ? "border border-danger text-danger"
      : tone === "quiet"
        ? "border border-line bg-white text-ink"
        : "bg-accent text-white";
  return (
    <button
      type="submit"
      name={name}
      value={value}
      disabled={pending}
      className={`rounded px-3 py-1.5 text-sm disabled:opacity-60 ${toneClass}`}
    >
      {pending ? "Working…" : children}
    </button>
  );
}
