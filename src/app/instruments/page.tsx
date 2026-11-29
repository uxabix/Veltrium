import Link from "next/link";
import { getDb } from "@/db/client";
import { EmptyState, Field, Notice, PageHeader, TextInput } from "@/components/ui";
import { Expandable } from "@/components/expandable";
import { SubmitButton } from "@/components/submit-button";
import { listInstrumentsDetailed } from "@/server/batteries";
import { createInstrumentAction, deleteInstrumentAction, updateInstrumentAction } from "../batteries/actions";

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
              <Expandable
                initiallyOpen={read("edit") === String(instrument.id)}
                summary={
                  <span className="flex items-center gap-3">
                    <span className="min-w-0 flex-1">
                      <span className="block font-medium">{instrument.name}</span>
                      <span className="block truncate text-xs text-muted">{instrument.notes || "No notes"}</span>
                    </span>
                    <span className="font-mono text-xs text-muted">{instrument.testCount} tests</span>
                  </span>
                }
              >
                <form action={updateInstrumentAction} className="grid gap-2 md:grid-cols-[1fr_1.4fr_auto]">
                    <input type="hidden" name="id" value={instrument.id} />
                    <Field label="Name"><TextInput name="name" defaultValue={instrument.name} required /></Field>
                    <Field label="Notes"><TextInput name="notes" defaultValue={instrument.notes} /></Field>
                    <div className="flex items-end"><SubmitButton tone="quiet">Save</SubmitButton></div>
                  </form>
                  {instrument.testCount > 0 ? (
                    <p className="text-xs text-muted">Recorded on {instrument.testCount} tests, so this instrument stays in the history and cannot be deleted.</p>
                  ) : (
                    <form action={deleteInstrumentAction} className="flex flex-wrap items-center gap-2 border-t border-line pt-3 text-sm">
                      <input type="hidden" name="id" value={instrument.id} />
                      <label className="flex items-center gap-1"><input type="checkbox" name="confirm" value="yes" /> Confirm delete</label>
                      <SubmitButton tone="danger">Delete instrument</SubmitButton>
                    </form>
                  )}
              </Expandable>
            </li>
          ))}
        </ul>
      )}
      <form action={createInstrumentAction} className="grid gap-3 border border-line bg-panel p-4 md:grid-cols-3">
        <h2 className="md:col-span-3 text-sm font-semibold uppercase tracking-wide text-muted">Add an instrument</h2>
        <input type="hidden" name="returnTo" value="/instruments" />
        <Field label="Name"><TextInput name="name" required placeholder="YR1035+" /></Field>
        <Field label="Notes"><TextInput name="notes" placeholder="4-wire milliohm meter" /></Field>
        <div className="flex items-end"><SubmitButton>Add instrument</SubmitButton></div>
      </form>
    </div>
  );
}
