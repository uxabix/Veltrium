import Link from "next/link";
import { getDb } from "@/db/client";
import { EmptyState, Field, Notice, PageHeader, TextInput } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { listInstrumentsDetailed } from "@/server/batteries";
import { createInstrumentAction } from "../batteries/actions";

export const dynamic = "force-dynamic";

export default async function InstrumentsPage({
  searchParams,
}: {
  searchParams: Record<string, string | string[] | undefined>;
}) {
  const read = (key: string) => {
    const value = searchParams[key];
    return Array.isArray(value) ? value[0] : value;
  };
  const query = (read("q") ?? "").trim().toLowerCase();
  const instruments = (await listInstrumentsDetailed(await getDb())).filter((instrument) => {
    if (!query) return true;
    return `${instrument.name} ${instrument.notes}`.toLowerCase().includes(query);
  });

  return (
    <div className="grid gap-5">
      <PageHeader
        title="Instruments"
        lede="Meters and loads that can be selected on a battery test."
        actions={<Link href="/batteries" className="text-sm text-accent underline">Back to battery lab</Link>}
      />
      <Notice notice={read("notice")} error={read("error")} />
      <form action="/instruments" className="grid gap-3 border border-line bg-panel p-3 sm:grid-cols-[1fr_auto]">
        <Field label="Search">
          <TextInput name="q" defaultValue={read("q") ?? ""} placeholder="YR1035, load, meter" />
        </Field>
        <div className="flex items-end">
          <button type="submit" className="rounded bg-accent px-3 py-1.5 text-sm text-white">Filter</button>
        </div>
      </form>
      {instruments.length === 0 ? (
        <EmptyState>No instruments match this filter.</EmptyState>
      ) : (
        <ul className="grid gap-2">
          {instruments.map((instrument) => (
            <li key={instrument.id} className="border border-line bg-panel">
              <Link href={`/instruments/${instrument.id}`} className="flex items-center gap-3 px-3 py-2 hover:bg-paper">
                {instrument.images[0] ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={instrument.images[0].url} alt="" className="h-10 w-10 border border-line bg-white object-contain" />
                ) : (
                  <span className="h-10 w-10 shrink-0 border border-dashed border-line" />
                )}
                <span className="min-w-0 flex-1">
                  <span className="block font-medium">{instrument.name}</span>
                  <span className="block truncate text-xs text-muted">{instrument.notes || "No notes"}</span>
                </span>
                <span className="font-mono text-xs text-muted">{instrument.testCount} tests</span>
                <span className="text-xs text-muted">View</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <form action={createInstrumentAction} className="grid gap-3 border border-line bg-panel p-4 md:grid-cols-3">
        <h2 className="md:col-span-3 text-sm font-semibold uppercase tracking-wide text-muted">Add an instrument</h2>
        <input type="hidden" name="returnTo" value="/instruments" />
        <Field label="Name"><TextInput name="name" required placeholder="YR1035+" /></Field>
        <Field label="Notes"><TextInput name="notes" placeholder="4-wire milliohm meter" /></Field>
        <Field label="Image URL"><TextInput name="imageUrl" type="url" placeholder="https://" /></Field>
        <Field label="Image caption"><TextInput name="imageCaption" placeholder="Front panel" /></Field>
        <div className="flex items-end"><SubmitButton>Add instrument</SubmitButton></div>
      </form>
    </div>
  );
}
