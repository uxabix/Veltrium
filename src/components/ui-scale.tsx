"use client";

import { useEffect, useState } from "react";
import { Minus, Plus } from "lucide-react";
import { buttonClass } from "@/components/styles";

const storageKey = "veltrium-ui-scale";
const min = 80;
const max = 150;
const step = 10;

function clamp(value: number) {
  return Math.min(max, Math.max(min, Math.round(value)));
}

function applyScale(value: number) {
  document.documentElement.style.fontSize = `${value}%`;
  localStorage.setItem(storageKey, String(value));
}

export function UiScale() {
  const [scale, setScale] = useState(100);
  const [draft, setDraft] = useState("100");

  useEffect(() => {
    const raw = localStorage.getItem(storageKey);
    const stored = raw === null ? NaN : Number(raw);
    const next = Number.isFinite(stored) ? clamp(stored) : 100;
    setScale(next);
    setDraft(String(next));
    applyScale(next);
  }, []);

  function commit(value: number) {
    const next = clamp(value);
    setScale(next);
    setDraft(String(next));
    applyScale(next);
  }

  return (
    <div className="flex shrink-0 items-center gap-0.5">
      <button type="button" className={buttonClass.ghost} aria-label="Decrease interface size" disabled={scale <= min} onClick={() => commit(scale - step)}>
        <Minus className="h-4 w-4" />
      </button>
      <input
        type="number"
        min={min}
        max={max}
        step={step}
        value={draft}
        aria-label="Interface size percent"
        className="w-14 rounded-md border border-line bg-panel px-1 py-1 text-center text-sm text-ink"
        onChange={(event) => setDraft(event.target.value)}
        onBlur={() => {
          const parsed = Number(draft);
          if (!Number.isFinite(parsed)) {
            setDraft(String(scale));
            return;
          }
          commit(parsed);
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.currentTarget.blur();
          }
        }}
      />
      <button type="button" className={buttonClass.ghost} aria-label="Increase interface size" disabled={scale >= max} onClick={() => commit(scale + step)}>
        <Plus className="h-4 w-4" />
      </button>
    </div>
  );
}
