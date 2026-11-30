import Link from "next/link";
import { notFound } from "next/navigation";
import { getDb } from "@/db/client";
import { Expandable } from "@/components/expandable";
import { Field, Notice, PageHeader, TextInput } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { listInstrumentActivity, listInstrumentsDetailed } from "@/server/batteries";
import { addInstrumentImageAction, deleteInstrumentAction, removeInstrumentImageAction, updateInstrumentAction } from "../../batteries/actions";

export const dynamic = "force-dynamic";

export default async function InstrumentPage({
  params,
  searchParams,
}: {
  params: { id: string };
  searchParams: Record<string, string | string[] | undefined>;
}) {
  const id = Number(params.id);
  if (!Number.isInteger(id)) notFound();
  const db = await getDb();
  const [instruments, tests] = await Promise.all([listInstrumentsDetailed(db), listInstrumentActivity(db, id)]);
  const instrument = instruments.find((item) => item.id === id);
  if (!instrument) notFound();
  const read = (key: string) => {
    const value = searchParams[key];
    return Array.isArray(value) ? value[0] : value;
  };

  return (
    <div className="grid max-w-3xl gap-5">
      <PageHeader
        title={instrument.name}
        lede="Test instrument"
        actions={<Link href="/instruments" className="text-sm text-accent underline">Back to instruments</Link>}
      />
      <Notice notice={read("notice")} error={read("error")} />
      <section className="grid gap-4 border border-line bg-panel p-4 md:grid-cols-[16rem_1fr]">
        {instrument.images.length > 0 ? (
          <div className="grid gap-3">
            {instrument.images.map((image) => (
              <figure key={image.id}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={image.url} alt={image.caption || instrument.name} className="h-56 w-full border border-line bg-white object-contain p-2" />
                <figcaption className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted">
                  <span>{image.caption || "Picture"}</span>
                  <form action={removeInstrumentImageAction} className="flex items-center gap-2">
                    <input type="hidden" name="id" value={instrument.id} />
                    <input type="hidden" name="imageId" value={image.id} />
                    <label className="flex items-center gap-1"><input type="checkbox" name="confirm" value="yes" /> Confirm</label>
                    <SubmitButton tone="danger">Remove</SubmitButton>
                  </form>
                </figcaption>
              </figure>
            ))}
          </div>
        ) : (
          <div className="flex h-56 items-center justify-center border border-dashed border-line text-sm text-muted">No picture yet</div>
        )}
        <div className="grid content-start gap-3 text-sm">
          <div>
            <p className="text-xs uppercase tracking-wide text-muted">Notes</p>
            <p className="whitespace-pre-wrap">{instrument.notes || "No notes"}</p>
          </div>
          <p className="font-mono text-xs text-muted">Recorded on {instrument.testCount} tests</p>
          <form action={addInstrumentImageAction} className="grid gap-2 border-t border-line pt-3">
            <input type="hidden" name="id" value={instrument.id} />
            <Field label="Image URL"><TextInput name="imageUrl" type="url" required placeholder="https://" /></Field>
            <Field label="Caption"><TextInput name="imageCaption" placeholder="Front panel" /></Field>
            <SubmitButton tone="quiet">Add picture</SubmitButton>
          </form>
        </div>
      </section>
      <section>
        <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-muted">Recent tests</h2>
        {tests.length === 0 ? <p className="text-sm text-muted">This instrument is not on a test yet.</p> : (
          <ul className="divide-y divide-line border border-line bg-panel">
            {tests.map((test) => (
              <li key={test.testId}>
                <Link href={`/batteries/${test.batteryId}`} className="flex items-baseline justify-between gap-3 px-3 py-2 hover:bg-paper">
                  <span className="font-mono text-sm">{test.code}</span>
                  <span className="text-xs text-muted">{test.testedAt.toISOString().slice(0, 10)} · {test.kind}{test.voided ? " · voided" : ""}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
      <Expandable initiallyOpen={Boolean(read("edit") || read("error"))} closedLabel="Edit" openLabel="Close editor" summary={<span className="text-sm font-medium">Edit this instrument</span>}>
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
    </div>
  );
}
