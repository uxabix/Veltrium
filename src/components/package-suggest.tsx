"use client";

import { useMemo, useState } from "react";
import { Field, TextInput } from "@/components/ui";

export type PackageChoice = {
  name: string;
  dimensions: string;
  notes: string;
  images: { url: string; caption: string }[];
};

export function PackageSuggest({
  name,
  defaultValue = "",
  packages,
  label,
}: {
  name: string;
  defaultValue?: string;
  packages: PackageChoice[];
  label: string;
}) {
  const [value, setValue] = useState(defaultValue);
  const [open, setOpen] = useState(false);
  const query = value.trim().toLowerCase();
  const matches = useMemo(() => {
    if (!query) return packages.slice(0, 8);
    return packages.filter((item) => item.name.toLowerCase().includes(query)).slice(0, 8);
  }, [packages, query]);
  const selected = packages.find((item) => item.name.toLowerCase() === query);

  return (
    <div className="grid gap-2">
      <Field label={label}>
        <TextInput
          name={name}
          value={value}
          autoComplete="off"
          placeholder="Type to search, or enter a new name"
          onChange={(event) => {
            setValue(event.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
        />
      </Field>
      {open && matches.length > 0 ? (
        <ul className="z-10 max-h-64 overflow-auto border border-line bg-white text-sm shadow-sm">
          {matches.map((item) => {
            const preview = item.images[0];
            return (
              <li key={item.name}>
                <button
                  type="button"
                  className="flex w-full items-center gap-2 px-2 py-1 text-left hover:bg-paper"
                  onMouseDown={(event) => {
                    event.preventDefault();
                    setValue(item.name);
                    setOpen(false);
                  }}
                >
                  {preview ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={preview.url}
                      alt={preview.caption || item.name}
                      className="h-10 w-10 shrink-0 border border-line bg-white object-contain"
                    />
                  ) : null}
                  <span>
                    {item.name}
                    {item.dimensions ? <span className="text-muted"> · {item.dimensions}</span> : null}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
      <div className="border border-dashed border-line bg-paper p-2 text-xs">
        {selected ? (
          <div className="mb-2">
            <p className="font-medium text-ink">{selected.name}</p>
            {selected.dimensions ? <p>Size: {selected.dimensions}</p> : <p className="text-muted">No size note yet.</p>}
            {selected.notes ? <p className="mt-1">{selected.notes}</p> : null}
            {selected.images.length > 0 ? (
              <div className="mt-2 flex flex-wrap gap-2">
                {selected.images.map((image) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img key={image.url} src={image.url} alt={image.caption || selected.name} className="h-14 w-14 border border-line bg-white object-contain" />
                ))}
              </div>
            ) : null}
          </div>
        ) : value.trim() ? (
          <p className="mb-2 text-muted">“{value.trim()}” will be added to the package list when you save.</p>
        ) : (
          <p className="mb-2 text-muted">Choose a known package or type one that is not in the list.</p>
        )}
        <div className="grid gap-2 sm:grid-cols-2">
          <Field label="Size note">
            <TextInput name="packageDimensions" defaultValue={selected?.dimensions ?? ""} placeholder="2.0 × 1.25 mm" key={`${value}-size`} />
          </Field>
          <Field label="Package comment">
            <TextInput name="packageNotes" defaultValue={selected?.notes ?? ""} placeholder="Pinout warning, polarity..." key={`${value}-notes`} />
          </Field>
          <Field label="Reference image URL">
            <TextInput name="packageImageUrl" type="url" placeholder="https://" />
          </Field>
          <Field label="Image caption">
            <TextInput name="packageImageCaption" placeholder="Top view" />
          </Field>
        </div>
      </div>
    </div>
  );
}
