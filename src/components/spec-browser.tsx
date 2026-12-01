"use client";

import { useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, Pencil, Search, X } from "lucide-react";
import { updateAttributeAction } from "@/app/catalog/actions";
import { buttonClass } from "@/components/styles";
import { Field, SelectInput, TextInput } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { specTone } from "@/lib/spec-color";

export type SpecRow = {
  id: number;
  code: string;
  label: string;
  dataType: string;
  unit: string | null;
  categoryId: number | null;
  subject: string;
  options: string;
};

export type SpecCategory = {
  id: number;
  parentId: number | null;
  name: string;
  description: string;
  path: string;
};

const typeLabels: Record<string, string> = {
  number: "Number",
  text: "Text",
  boolean: "Yes / no",
  enum: "List",
};

const subjectLabels: Record<string, string> = {
  component: "Component",
  battery_model: "Battery",
};

export function SpecBrowser({
  definitions,
  categories,
}: {
  definitions: SpecRow[];
  categories: SpecCategory[];
}) {
  const [tab, setTab] = useState<"specs" | "categories">("specs");
  const [query, setQuery] = useState("");
  const [subject, setSubject] = useState("all");
  const [dataType, setDataType] = useState("all");
  const [categoryId, setCategoryId] = useState<number | "all" | "shared">("all");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [page, setPage] = useState(1);

  const byId = useMemo(() => new Map(categories.map((category) => [category.id, category])), [categories]);
  const childIds = useMemo(() => {
    const map = new Map<number, number[]>();
    for (const category of categories) {
      if (category.parentId == null) continue;
      const list = map.get(category.parentId) ?? [];
      list.push(category.id);
      map.set(category.parentId, list);
    }
    return map;
  }, [categories]);

  function branchIds(id: number) {
    const ids = new Set<number>([id]);
    const queue = [id];
    while (queue.length) {
      const current = queue.pop()!;
      for (const child of childIds.get(current) ?? []) {
        if (!ids.has(child)) {
          ids.add(child);
          queue.push(child);
        }
      }
    }
    return ids;
  }

  const selectedBranch = typeof categoryId === "number" ? branchIds(categoryId) : null;
  const needle = query.trim().toLowerCase();
  const visible = definitions.filter((definition) => {
    if (subject !== "all" && definition.subject !== subject) return false;
    if (dataType !== "all" && definition.dataType !== dataType) return false;
    if (categoryId === "shared" && definition.categoryId != null) return false;
    if (selectedBranch && (definition.categoryId == null || !selectedBranch.has(definition.categoryId))) return false;
    if (!needle) return true;
    const path = definition.categoryId ? byId.get(definition.categoryId)?.path ?? "" : "shared";
    return `${definition.label} ${definition.code} ${definition.unit ?? ""} ${definition.options} ${path}`.toLowerCase().includes(needle);
  });

  const pageSize = 25;
  const totalPages = Math.max(1, Math.ceil(visible.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const pageRows = visible.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const groups = new Map<string, SpecRow[]>();
  for (const definition of pageRows) {
    const title = definition.categoryId ? byId.get(definition.categoryId)?.path || "Category" : "Shared by every category";
    const bucket = groups.get(title) ?? [];
    bucket.push(definition);
    groups.set(title, bucket);
  }
  const groupNames = [...groups.keys()].sort((a, b) => a.localeCompare(b));
  const orderedGroups = [
    ...groupNames.filter((name) => name.startsWith("Shared")),
    ...groupNames.filter((name) => !name.startsWith("Shared")),
  ];
  const editing = definitions.find((definition) => definition.id === editingId) ?? null;
  const filtersActive = query.trim() !== "" || subject !== "all" || dataType !== "all" || categoryId !== "all";

  function showCategory(id: number | "shared") {
    setCategoryId(id);
    setTab("specs");
  }

  return (
    <div className="grid gap-4">
      <div className="flex gap-1 border-b border-line">
        <TabButton active={tab === "specs"} onClick={() => setTab("specs")}>Specifications · {definitions.length}</TabButton>
        <TabButton active={tab === "categories"} onClick={() => setTab("categories")}>Categories · {categories.length}</TabButton>
      </div>

      {tab === "specs" ? (
        <>
          <div className="grid gap-3 rounded-lg border border-line bg-panel p-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setPage(1);
                }}
                placeholder="Label, code, unit, or category"
                aria-label="Search specifications"
                className="w-full rounded-md border border-line bg-panel py-1.5 pl-8 pr-8 text-sm text-ink"
              />
              {query ? (
                <button type="button" aria-label="Clear search" className="absolute right-2 top-1/2 -translate-y-1/2 text-muted" onClick={() => setQuery("")}>
                  <X className="h-4 w-4" />
                </button>
              ) : null}
            </div>
            <div className="flex flex-wrap gap-2">
              <FilterSelect label="Applies to" value={subject} onChange={(value) => { setSubject(value); setPage(1); }} options={[["all", "All"], ["component", "Components"], ["battery_model", "Batteries"]]} />
              <FilterSelect label="Type" value={dataType} onChange={(value) => { setDataType(value); setPage(1); }} options={[["all", "All types"], ["number", "Number"], ["text", "Text"], ["boolean", "Yes / no"], ["enum", "List"]]} />
              <label className="grid gap-1 text-xs text-muted">
                Category
                <select
                  value={categoryId === "all" || categoryId === "shared" ? categoryId : String(categoryId)}
                  onChange={(event) => {
                    const value = event.target.value;
                    setCategoryId(value === "all" || value === "shared" ? value : Number(value));
                    setPage(1);
                  }}
                  className="rounded-md border border-line bg-panel px-2 py-1.5 text-sm text-ink"
                >
                  <option value="all">All categories</option>
                  <option value="shared">Shared by every category</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>{category.path}</option>
                  ))}
                </select>
              </label>
              {filtersActive ? (
                <button
                  type="button"
                  className={`${buttonClass.ghost} self-end`}
                  onClick={() => {
                    setQuery("");
                    setSubject("all");
                    setDataType("all");
                    setCategoryId("all");
                    setPage(1);
                  }}
                >
                  Clear
                </button>
              ) : null}
            </div>
          </div>
          <p className="text-xs text-muted">{visible.length === 1 ? "1 specification" : `${visible.length} specifications`}</p>
          {visible.length === 0 ? (
            <p className="rounded-lg border border-dashed border-line bg-panel px-4 py-8 text-center text-sm text-muted">Nothing matches these filters.</p>
          ) : (
            <div className="grid gap-4">
              {orderedGroups.map((name) => (
                <section key={name}>
                  <h2 className="mb-2 text-sm font-semibold">{name} <span className="font-normal text-muted">{groups.get(name)!.length}</span></h2>
                  <ul className="divide-y divide-line overflow-hidden rounded-lg border border-line bg-panel">
                    {groups.get(name)!.map((definition) => (
                      <li key={definition.id}>
                        <button type="button" className="flex w-full items-center gap-3 px-3 py-2 text-left hover:bg-paper" onClick={() => setEditingId(definition.id)}>
                          <span className="min-w-0 flex-1">
                            <span className="block font-medium">{definition.label}</span>
                            <span className="block truncate font-mono text-xs text-muted">{definition.code}</span>
                          </span>
                          <span className={`hidden rounded px-1.5 py-0.5 font-mono text-xs sm:inline ${specTone({ unit: definition.unit, label: definition.label, code: definition.code }).chip}`}>
                            {definition.dataType === "enum" ? definition.options || "List" : definition.unit || typeLabels[definition.dataType] || definition.dataType}
                          </span>
                          <span className="hidden text-xs text-muted md:inline">{typeLabels[definition.dataType] || definition.dataType}</span>
                          <span className="hidden text-xs text-muted lg:inline">{subjectLabels[definition.subject] || definition.subject}</span>
                          <Pencil className="h-4 w-4 shrink-0 text-muted" />
                        </button>
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          )}
          {totalPages > 1 ? (
            <SpecPager page={currentPage} totalPages={totalPages} onPage={setPage} />
          ) : null}
        </>
      ) : (
        <CategoryTree categories={categories} definitions={definitions} onShow={showCategory} />
      )}

      {editing ? (
        <div className="fixed inset-0 z-40 flex justify-end bg-black/40" onMouseDown={() => setEditingId(null)}>
          <form
            action={updateAttributeAction}
            role="dialog"
            aria-label={`Edit ${editing.label}`}
            className="grid h-full w-full max-w-md content-start gap-3 overflow-y-auto border-l border-line bg-panel p-5"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold">{editing.label}</h2>
                <p className="font-mono text-xs text-muted">{editing.code} · {typeLabels[editing.dataType] || editing.dataType} · {subjectLabels[editing.subject] || editing.subject}</p>
              </div>
              <button type="button" aria-label="Close" className={buttonClass.ghost} onClick={() => setEditingId(null)}>
                <X className="h-4 w-4" />
              </button>
            </div>
            <input type="hidden" name="id" value={editing.id} />
            <Field label="Label" required>
              <TextInput name="label" defaultValue={editing.label} required />
            </Field>
            {editing.dataType === "number" ? (
              <Field label="Unit"><TextInput name="unit" defaultValue={editing.unit ?? ""} placeholder="V, Ω, µF" /></Field>
            ) : (
              <input type="hidden" name="unit" value={editing.unit ?? ""} />
            )}
            <Field label="Limit to category">
              <SelectInput name="categoryId" defaultValue={editing.categoryId ? String(editing.categoryId) : ""}>
                <option value="">Any category</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>{category.path}</option>
                ))}
              </SelectInput>
            </Field>
            {editing.dataType === "enum" ? (
              <Field label="Options" hint="Comma-separated. Saving replaces the current list.">
                <TextInput name="options" defaultValue={editing.options} />
              </Field>
            ) : null}
            <p className="text-xs text-muted">Code, type, and whether this applies to components or batteries stay fixed so existing values keep their meaning.</p>
            <SubmitButton>Save changes</SubmitButton>
          </form>
        </div>
      ) : null}
    </div>
  );
}

function TabButton({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`-mb-px border-b-2 px-3 py-2 text-sm ${active ? "border-accent font-medium text-ink" : "border-transparent text-muted hover:text-ink"}`}
    >
      {children}
    </button>
  );
}

function FilterSelect({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: [string, string][];
}) {
  return (
    <label className="grid gap-1 text-xs text-muted">
      {label}
      <select value={value} onChange={(event) => onChange(event.target.value)} className="rounded-md border border-line bg-panel px-2 py-1.5 text-sm text-ink">
        {options.map(([id, text]) => (
          <option key={id} value={id}>{text}</option>
        ))}
      </select>
    </label>
  );
}

function CategoryTree({
  categories,
  definitions,
  onShow,
}: {
  categories: SpecCategory[];
  definitions: SpecRow[];
  onShow: (id: number | "shared") => void;
}) {
  const counts = new Map<number, number>();
  let shared = 0;
  for (const definition of definitions) {
    if (definition.categoryId == null) shared += 1;
    else counts.set(definition.categoryId, (counts.get(definition.categoryId) ?? 0) + 1);
  }
  const roots = categories.filter((category) => category.parentId == null);

  function nodes(parentId: number | null) {
    const items = categories.filter((category) => (category.parentId ?? null) === parentId);
    if (items.length === 0) return null;
    return (
      <ul className={parentId == null ? "grid gap-2" : "ml-4 grid gap-2 border-l border-line pl-3"}>
        {items.map((category) => {
          const children = categories.some((item) => item.parentId === category.id);
          const count = counts.get(category.id) ?? 0;
          const countLabel = count === 1 ? "1 specification" : `${count} specifications`;
          const body = (
            <>
              <span className="min-w-0 flex-1">
                <span className="block font-medium">{category.name}</span>
                {category.description ? <span className="block truncate text-xs text-muted">{category.description}</span> : null}
              </span>
              <button
                type="button"
                className="text-xs text-accent"
                onClick={(event) => {
                  event.preventDefault();
                  event.stopPropagation();
                  onShow(category.id);
                }}
              >
                {countLabel}
              </button>
            </>
          );
          return (
            <li key={category.id}>
              {children ? (
                <details className="group rounded-lg border border-line bg-panel">
                  <summary className="flex cursor-pointer list-none items-center gap-2 px-3 py-2 [&::-webkit-details-marker]:hidden">
                    <ChevronRight className="h-4 w-4 text-muted transition group-open:rotate-90" />
                    {body}
                  </summary>
                  <div className="px-3 pb-3">{nodes(category.id)}</div>
                </details>
              ) : (
                <div className="flex items-center gap-2 rounded-lg border border-line bg-panel px-3 py-2 pl-9">
                  {body}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <div className="grid gap-3">
      <button type="button" className="flex items-center justify-between rounded-lg border border-line bg-panel px-3 py-2 text-left hover:bg-paper" onClick={() => onShow("shared")}>
        <span>
          <span className="block font-medium">Shared by every category</span>
          <span className="block text-xs text-muted">Not limited to one branch of the tree.</span>
        </span>
        <span className="text-xs text-accent">{shared === 1 ? "1 specification" : `${shared} specifications`}</span>
      </button>
      {roots.length === 0 ? <p className="text-sm text-muted">No categories yet.</p> : nodes(null)}
    </div>
  );
}

function SpecPager({ page, totalPages, onPage }: { page: number; totalPages: number; onPage: (page: number) => void }) {
  const [draft, setDraft] = useState(String(page));
  useEffect(() => setDraft(String(page)), [page]);
  const go = (target: number) => onPage(Math.min(totalPages, Math.max(1, target)));
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 text-sm" aria-label="Pagination">
      <form
        className="flex flex-wrap items-center gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          go(Math.trunc(Number(draft)) || 1);
        }}
      >
        <span className="text-xs text-muted">
          Page <span className="font-semibold tabular-nums text-ink">{page}</span> of{" "}
          <span className="tabular-nums">{totalPages}</span>
        </span>
        <input
          className="w-14 rounded-md border border-line bg-panel px-2 py-1 text-center text-xs font-medium tabular-nums"
          value={draft}
          inputMode="numeric"
          aria-label="Page number"
          onChange={(event) => setDraft(event.target.value.replace(/[^\d]/g, ""))}
        />
        <button type="submit" className={buttonClass.quiet}>Go</button>
      </form>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className={buttonClass.quiet} disabled={page <= 1} onClick={() => go(1)}><ChevronsLeft className="h-3.5 w-3.5" /> First</button>
        <button type="button" className={buttonClass.quiet} disabled={page <= 1} onClick={() => go(page - 1)}><ChevronLeft className="h-3.5 w-3.5" /> Previous</button>
        <span
          className="inline-flex min-w-[4.5rem] items-center justify-center rounded-md border border-accent/40 bg-accent/10 px-2.5 py-1 text-xs font-semibold tabular-nums text-ink"
          aria-current="page"
        >
          {page} / {totalPages}
        </span>
        <button type="button" className={buttonClass.quiet} disabled={page >= totalPages} onClick={() => go(page + 1)}>Next <ChevronRight className="h-3.5 w-3.5" /></button>
        <button type="button" className={buttonClass.quiet} disabled={page >= totalPages} onClick={() => go(totalPages)}>Last <ChevronsRight className="h-3.5 w-3.5" /></button>
      </div>
    </div>
  );
}
