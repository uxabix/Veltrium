import Link from "next/link";
import { getDb } from "@/db/client";
import { EmptyState, Field, Notice, PageHeader, TextArea, TextInput } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { listChemistries } from "@/server/chemistries";
import { saveChemistryAction } from "./actions";

export const dynamic = "force-dynamic";

export default async function ChemistriesPage({
  searchParams,
}: {
  searchParams: Record<string, string | string[] | undefined>;
}) {
  const read = (key: string) => {
    const value = searchParams[key];
    return Array.isArray(value) ? value[0] : value;
  };
  const queryText = read("q") ?? "";
  const query = queryText.trim().toLowerCase();
  const returnTo = queryText ? `/chemistries?q=${encodeURIComponent(queryText)}` : "/chemistries";
  const chemistries = (await listChemistries(await getDb())).filter((chemistry) => {
    if (!query) return true;
    return [chemistry.name, chemistry.notes].join(" ").toLowerCase().includes(query);
  });
  return (
    <div className="grid gap-5">
      <PageHeader
        title="Chemistries"
        lede="Standard battery chemistries. Open one to read its voltage and temperature notes, and to see which models use it."
      />
      <Notice notice={read("notice")} error={read("error")} />
      <form action="/chemistries" className="grid gap-3 border border-line bg-panel p-3 sm:grid-cols-[1fr_auto]">
        <Field label="Search">
          <TextInput name="q" defaultValue={queryText} placeholder="Name or note" />
        </Field>
        <div className="flex items-end">
          <button type="submit" className="rounded bg-accent px-3 py-1.5 text-sm text-white">Filter</button>
        </div>
      </form>
      {chemistries.length === 0 ? <EmptyState>No chemistries match this filter.</EmptyState> : (
        <ul className="grid gap-2">
          {chemistries.map((chemistry) => (
            <li key={chemistry.id} className="border border-line bg-panel">
              <Link href={`/chemistries/${chemistry.id}`} className="block px-3 py-2 hover:bg-paper">
                <span className="block font-medium">{chemistry.name}</span>
                <span className="block truncate text-xs text-muted">{chemistry.notes || "No notes yet"}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <form action={saveChemistryAction} className="grid gap-3 border border-line bg-panel p-4">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">Add a chemistry</h2>
        <input type="hidden" name="returnTo" value={returnTo} />
        <Field label="Name"><TextInput name="name" required placeholder="NMC" /></Field>
        <Field label="Notes"><TextArea name="notes" rows={3} placeholder="Nominal voltage, charge limit, cutoff, temperature..." /></Field>
        <SubmitButton>Add chemistry</SubmitButton>
      </form>
    </div>
  );
}
