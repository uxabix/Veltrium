"use client";

import { useEffect, useState, type ReactNode } from "react";
import { MoreHorizontal, Plus, X } from "lucide-react";
import { SubmitButton } from "@/components/submit-button";
import { buttonClass } from "@/components/styles";

export function ActionPanel({
  label,
  title,
  children,
  tone = "primary",
  wide = false,
}: {
  label: string;
  title: string;
  children: ReactNode;
  tone?: "primary" | "quiet";
  wide?: boolean;
}) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);
  return (
    <>
      <button type="button" className={tone === "quiet" ? buttonClass.quiet : buttonClass.primary} onClick={() => setOpen(true)}>
        {tone === "primary" ? <Plus className="h-4 w-4" /> : null}
        {label}
      </button>
      {open ? (
        <div className="fixed inset-0 z-40 flex justify-end bg-black/40" onMouseDown={() => setOpen(false)}>
          <div
            role="dialog"
            aria-label={title}
            className={`h-full w-full overflow-y-auto border-l border-line bg-panel p-5 ${wide ? "max-w-3xl" : "max-w-xl"}`}
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 className="text-lg font-semibold">{title}</h2>
              <button type="button" className={buttonClass.ghost} aria-label="Close" onClick={() => setOpen(false)}>
                <X className="h-4 w-4" />
              </button>
            </div>
            {children}
          </div>
        </div>
      ) : null}
    </>
  );
}

export function ConfirmButton({
  action,
  title,
  body,
  confirmLabel,
  hidden,
  children,
  extra,
  tone = "danger",
}: {
  action: (formData: FormData) => void | Promise<void>;
  title: string;
  body: string;
  confirmLabel: string;
  hidden?: Record<string, string | number>;
  children: ReactNode;
  extra?: ReactNode;
  tone?: "danger" | "quiet";
}) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);
  return (
    <>
      <button type="button" className={tone === "quiet" ? buttonClass.quiet : buttonClass.danger} onClick={() => setOpen(true)}>
        {children}
      </button>
      {open ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onMouseDown={() => setOpen(false)}>
          <form
            action={action}
            role="dialog"
            aria-label={title}
            className="grid w-full max-w-md gap-3 rounded-lg border border-line bg-panel p-5"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <h2 className="text-lg font-semibold">{title}</h2>
              <button type="button" aria-label="Close" className={buttonClass.ghost} onClick={() => setOpen(false)}>
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-sm text-muted">{body}</p>
            {Object.entries(hidden ?? {}).map(([key, value]) => (
              <input key={key} type="hidden" name={key} value={value} />
            ))}
            <input type="hidden" name="confirm" value="yes" />
            {extra}
            <div className="flex justify-end gap-2">
              <button type="button" className={buttonClass.quiet} onClick={() => setOpen(false)}>Cancel</button>
              <SubmitButton tone="danger">{confirmLabel}</SubmitButton>
            </div>
          </form>
        </div>
      ) : null}
    </>
  );
}

export function RowMenu({ label, children }: { label: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <span className="relative inline-flex">
      <button type="button" aria-label={label} className={buttonClass.ghost} onClick={() => setOpen((value) => !value)}>
        <MoreHorizontal className="h-4 w-4" />
      </button>
      {open ? (
        <span className="absolute right-0 z-20 mt-8 grid min-w-44 gap-1 rounded-md border border-line bg-panel p-2 shadow-sm">
          {children}
        </span>
      ) : null}
    </span>
  );
}
