"use client";

import { useEffect, useState } from "react";
import { Bookmark, Trash2 } from "lucide-react";
import { buttonClass } from "@/components/styles";
import { TextInput } from "@/components/ui";

type Saved = { name: string; query: string };

const key = "veltrium.finder";

export function SavedSearches({ query }: { query: string }) {
  const [items, setItems] = useState<Saved[]>([]);
  const [name, setName] = useState("");
  useEffect(() => {
    try {
      const raw = localStorage.getItem(key);
      setItems(raw ? (JSON.parse(raw) as Saved[]) : []);
    } catch {
      setItems([]);
    }
  }, []);

  function persist(next: Saved[]) {
    setItems(next);
    localStorage.setItem(key, JSON.stringify(next));
  }

  return (
    <div className="grid gap-2 rounded-lg border border-line bg-panel p-3">
      <p className="text-sm font-medium">Saved searches</p>
      {items.length === 0 ? <p className="text-xs text-muted">Save the current filters to reopen them later on this browser.</p> : null}
      <ul className="grid gap-1">
        {items.map((item) => (
          <li key={item.name} className="flex items-center justify-between gap-2 text-sm">
            <a href={`/finder?${item.query}`} className="truncate text-accent">{item.name}</a>
            <button type="button" aria-label={`Remove ${item.name}`} className={buttonClass.ghost} onClick={() => persist(items.filter((entry) => entry.name !== item.name))}>
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </li>
        ))}
      </ul>
      <div className="flex gap-2">
        <TextInput value={name} onChange={(event) => setName(event.target.value)} placeholder="Name" />
        <button
          type="button"
          className={buttonClass.quiet}
          onClick={() => {
            const trimmed = name.trim();
            if (!trimmed) return;
            persist([...items.filter((item) => item.name !== trimmed), { name: trimmed, query }]);
            setName("");
          }}
        >
          <Bookmark className="h-4 w-4" />
          Save
        </button>
      </div>
    </div>
  );
}
