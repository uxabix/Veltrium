"use client";

import { useState } from "react";

export function PartImagesSearchField({ defaultOn }: { defaultOn: boolean }) {
  const [on, setOn] = useState(defaultOn);

  return (
    <label className="flex items-center gap-2 text-sm">
      {!on ? <input type="hidden" name="pics" value="0" /> : null}
      <input
        type="checkbox"
        name={on ? "pics" : undefined}
        value="1"
        checked={on}
        onChange={(event) => setOn(event.target.checked)}
      />
      Show row images
    </label>
  );
}