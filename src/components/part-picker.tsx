"use client";

import { useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import { controlClass } from "@/components/styles";

export function PartPicker({
  name,
  parts,
  required,
  defaultValue = "",
  placeholder = "Search by name or MPN",
}: {
  name: string;
  parts: { id: number; label: string; detail?: string }[];
  required?: boolean;
  defaultValue?: string;
  placeholder?: string;
}) {
  const [query, setQuery] = useState("");
  const [id, setId] = useState(defaultValue);
  const selected = parts.find((part) => String(part.id) === id);
  const matches = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return parts
      .filter((part) => `${part.label} ${part.detail ?? ""}`.toLowerCase().includes(needle))
      .slice(0, 12);
  }, [parts, query]);

  return (
    <div className="relative">
      <input type="hidden" name={name} value={id} />
      {selected ? (
        <div className={`${controlClass} flex items-center justify-between gap-2`}>
          <span className="min-w-0 truncate">{selected.label}</span>
          <button type="button" aria-label="Clear part" onClick={() => { setId(""); setQuery(""); }}>
            <X className="h-4 w-4 text-muted" />
          </button>
        </div>
      ) : (
        <>
          <div className="relative">
            <Search className="pointer-events-none absolute left-2 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              value={query}
              required={required}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={placeholder}
              className={`${controlClass} pl-8`}
            />
          </div>
          {query.trim() ? (
            <ul className="absolute z-20 mt-1 max-h-60 w-full overflow-auto rounded-md border border-line bg-panel">
              {matches.length === 0 ? <li className="px-3 py-2 text-sm text-muted">No matches</li> : null}
              {matches.map((part) => (
                <li key={part.id}>
                  <button
                    type="button"
                    className="block w-full px-3 py-2 text-left text-sm hover:bg-paper"
                    onClick={() => {
                      setId(String(part.id));
                      setQuery("");
                    }}
                  >
                    <span className="block">{part.label}</span>
                    {part.detail ? <span className="block text-xs text-muted">{part.detail}</span> : null}
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </>
      )}
    </div>
  );
}
