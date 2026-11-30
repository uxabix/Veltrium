import Link from "next/link";
import { notFound } from "next/navigation";
import { getDb } from "@/db/client";
import { Expandable } from "@/components/expandable";
import { Field, Notice, PageHeader, TextArea, TextInput } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { getChemistry, listChemistryModels } from "@/server/chemistries";
import { deleteChemistryAction, saveChemistryAction } from "../actions";

export const dynamic = "force-dynamic";

export default async function ChemistryPage({
  params,
  searchParams,
}: {
  params: { id: string };
  searchParams: Record<string, string | string[] | undefined>;
}) {
  const id = Number(params.id);
  if (!Number.isInteger(id)) notFound();
  const db = await getDb();
  const chemistry = await getChemistry(db, id);
  if (!chemistry) notFound();
  const usage = await listChemistryModels(db, chemistry.name);
  const read = (key: string) => {
    const value = searchParams[key];
    return Array.isArray(value) ? value[0] : value;
  };
  const self = `/chemistries/${chemistry.id}`;
  return (
    <div className="grid max-w-4xl gap-5">
      <PageHeader
        title={chemistry.name}
        lede="Battery chemistry"
        actions={<Link href="/chemistries" className="text-sm text-accent underline">Back to the list</Link>}
      />
      <Notice notice={read("notice")} error={read("error")} />
      <section className="border border-line bg-panel p-4">
        <h2 className="text-xs uppercase tracking-wide text-muted">Notes</h2>
        <p className="mt-2 whitespace-pre-wrap text-sm">{chemistry.notes || "No notes yet. Use Edit to record voltage and temperature limits."}</p>
      </section>
      <section>
        <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-muted">Models</h2>
        {usage.models.length === 0 ? <p className="text-sm text-muted">No battery models use this chemistry yet.</p> : (
          <ul className="divide-y divide-line border border-line bg-panel">
            {usage.models.map((model) => (
              <li key={model.id}>
                <Link href={`/batteries#model-${model.id}`} className="grid gap-0.5 px-3 py-2 hover:bg-paper">
                  <span className="font-medium">{[model.manufacturer, model.model].filter(Boolean).join(" ")}</span>
                  <span className="text-xs text-muted">{[model.formFactor, model.nominalVoltageV ? `${model.nominalVoltageV} V` : "", model.nominalCapacityMah ? `${model.nominalCapacityMah} mAh` : ""].filter(Boolean).join(" · ")}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
      <section>
        <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-muted">Cells</h2>
        {usage.cells.length === 0 ? <p className="text-sm text-muted">No tracked cells use this chemistry.</p> : (
          <ul className="divide-y divide-line border border-line bg-panel">
            {usage.cells.map((cell) => (
              <li key={cell.id}>
                <Link href={`/batteries/${cell.id}`} className="flex items-baseline justify-between gap-3 px-3 py-2 hover:bg-paper">
                  <span className="font-mono text-sm">{cell.code}</span>
                  <span className="text-xs text-muted">{cell.model}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
      <Expandable initiallyOpen={Boolean(read("error"))} closedLabel="Edit" openLabel="Close editor" summary={<span className="text-sm font-medium">Edit this chemistry</span>}>
        <form action={saveChemistryAction} className="grid gap-2">
          <input type="hidden" name="id" value={chemistry.id} />
          <input type="hidden" name="returnTo" value={self} />
          <Field label="Name"><TextInput name="name" defaultValue={chemistry.name} required /></Field>
          <Field label="Notes"><TextArea name="notes" defaultValue={chemistry.notes} rows={5} placeholder="Charge voltage, cutoff, operating temperature..." /></Field>
          <SubmitButton tone="quiet">Save chemistry</SubmitButton>
        </form>
        <form action={deleteChemistryAction} className="flex flex-wrap items-center gap-2 border-t border-line pt-3 text-sm">
          <input type="hidden" name="id" value={chemistry.id} />
          <input type="hidden" name="returnTo" value={self} />
          <p className="w-full text-xs text-muted">Deleting removes the catalog entry. Models keep the chemistry name as text.</p>
          <label className="flex items-center gap-1"><input type="checkbox" name="confirm" value="yes" /> Confirm delete</label>
          <SubmitButton tone="danger">Delete chemistry</SubmitButton>
        </form>
      </Expandable>
    </div>
  );
}
