"use client";

import { useEffect, useState } from "react";

export function PagerJump({
  page,
  totalPages,
  param,
  formAction,
  hiddenFields,
  inputId,
}: {
  page: number;
  totalPages: number;
  param: string;
  formAction: string;
  hiddenFields: { name: string; value: string }[];
  inputId: string;
}) {
  const [draft, setDraft] = useState(String(page));
  useEffect(() => {
    setDraft(String(page));
  }, [page]);

  return (
    <form action={formAction} method="get" className="flex flex-wrap items-center gap-2">
      {hiddenFields.map(({ name, value }) => (
        <input key={`${name}-${value}`} type="hidden" name={name} value={value} />
      ))}
      <span className="text-xs text-muted">
        Page <span className="font-semibold tabular-nums text-ink">{page}</span> of{" "}
        <span className="tabular-nums">{totalPages}</span>
      </span>
      <label className="sr-only" htmlFor={inputId}>
        Jump to page
      </label>
      <input
        id={inputId}
        name={param}
        inputMode="numeric"
        min={1}
        max={totalPages}
        value={draft}
        required
        onChange={(event) => setDraft(event.target.value.replace(/[^\d]/g, ""))}
        className="w-14 rounded-md border border-line bg-panel px-2 py-1 text-center text-xs font-medium tabular-nums"
        aria-label="Page number"
      />
      <button type="submit" className="rounded-md border border-line bg-panel px-2 py-1 text-xs">
        Go
      </button>
    </form>
  );
}