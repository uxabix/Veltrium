"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Columns2 } from "lucide-react";
import { buttonClass } from "@/components/styles";

export function ComparePicker({ action, children }: { action: string; children: ReactNode }) {
  const [count, setCount] = useState(0);

  function sync(form: HTMLFormElement) {
    const boxes = [...form.querySelectorAll<HTMLInputElement>('input[name="ids"]')];
    const selected = boxes.filter((box) => box.checked).length;
    setCount(selected);
    form.querySelectorAll("tr").forEach((row) => {
      const box = row.querySelector<HTMLInputElement>('input[name="ids"]');
      if (!box) return;
      row.toggleAttribute("data-selected", box.checked);
    });
    const all = form.querySelector<HTMLInputElement>('input[data-select-all="true"]');
    if (all) all.checked = boxes.length > 0 && selected === boxes.length;
  }

  return (
    <form
      action={action}
      method="get"
      onChange={(event) => {
        const form = event.currentTarget;
        const target = event.target as HTMLInputElement;
        if (target.dataset.selectAll === "true") {
          form.querySelectorAll<HTMLInputElement>('input[name="ids"]').forEach((box) => {
            box.checked = target.checked;
          });
        }
        sync(form);
      }}
    >
      <div className="mb-2 flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-muted">
          {count === 0 ? "Select rows to compare them." : `${count} selected`}
        </p>
        <button
          type="submit"
          className={buttonClass.quiet}
          disabled={count < 2}
          title={count < 2 ? "Select at least 2 rows" : "Compare selected"}
        >
          <Columns2 className="h-4 w-4" />
          Compare
        </button>
      </div>
      {children}
    </form>
  );
}

export function ClickRows({ children }: { children: ReactNode }) {
  return (
    <div
      onClick={(event) => {
        const target = event.target as HTMLElement;
        if (target.closest("a, button, input, label, select, textarea")) return;
        const row = target.closest("tr[data-href]");
        const href = row?.getAttribute("data-href");
        if (href) window.location.assign(href);
      }}
    >
      {children}
    </div>
  );
}

export function DiffTable({
  columns,
  rows,
}: {
  columns: { id: string; name: string; href: string }[];
  rows: { label: string; values: string[]; numeric?: boolean }[];
}) {
  const [onlyDiff, setOnlyDiff] = useState(false);
  const visible = rows.filter((row) => !onlyDiff || new Set(row.values).size > 1);
  return (
    <div className="grid gap-3">
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={onlyDiff} onChange={(event) => setOnlyDiff(event.target.checked)} />
        Only differences
      </label>
      <div className="overflow-hidden rounded-lg border border-line bg-panel">
        <div className="max-md:overflow-x-auto">
          <table className="w-full min-w-[40rem] border-collapse text-sm">
            <thead className="bg-paper text-left text-xs text-muted">
              <tr>
                <th className="sticky left-0 z-10 bg-paper px-3 py-2">Property</th>
                {columns.map((column) => (
                  <th key={column.id} className="px-3 py-2">
                    <a href={column.href} className="text-accent">{column.name}</a>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {visible.map((row) => {
                const numbers = row.numeric ? row.values.map((value) => Number(String(value).split(" ")[0])) : [];
                const finite = numbers.filter((value) => Number.isFinite(value));
                const min = finite.length ? Math.min(...finite) : null;
                const max = finite.length ? Math.max(...finite) : null;
                const differs = new Set(row.values).size > 1;
                return (
                  <tr key={row.label} className={`border-t border-line ${differs ? "bg-amber-50/40" : ""}`}>
                    <td className="sticky left-0 bg-panel px-3 py-2 font-medium text-muted">{row.label}</td>
                    {row.values.map((value, index) => {
                      const numeric = numbers[index];
                      const mark = row.numeric && differs && Number.isFinite(numeric) && (numeric === min || numeric === max);
                      return (
                        <td key={columns[index]!.id} className={`px-3 py-2 font-mono text-xs ${mark ? "font-semibold text-ink" : ""}`}>
                          {value}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function useDirtyForm() {
  const [dirty, setDirty] = useState(false);
  useEffect(() => {
    if (!dirty) return;
    function onLeave(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = "";
    }
    window.addEventListener("beforeunload", onLeave);
    return () => window.removeEventListener("beforeunload", onLeave);
  }, [dirty]);
  return { dirty, mark: () => setDirty(true) };
}
