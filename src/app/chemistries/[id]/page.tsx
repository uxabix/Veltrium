import Link from "next/link";
import { notFound } from "next/navigation";
import { getDb } from "@/db/client";
import { ConfirmButton } from "@/components/overlays";
import { Expandable } from "@/components/expandable";
import { Field, Notice, PageHeader, Pager, TextArea, TextInput } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { backCrumb, mergeSearchHref, readNamedPage, slicePage } from "@/lib/paging";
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
  const modelsPage = slicePage(usage.models, readNamedPage(searchParams, "modelsPage"));
  const cellsPage = slicePage(usage.cells, readNamedPage(searchParams, "cellsPage"));

  return (
    <div className="grid max-w-4xl gap-5">
      <PageHeader
        title={chemistry.name}
        lede="Battery chemistry"
        crumbs={[backCrumb("Chemistries", "/chemistries", searchParams.from), { label: chemistry.name }]}
      />
      <Notice notice={read("notice")} error={read("error")} />
      <section className="border border-line bg-panel p-4">
        <h2 className="text-xs uppercase tracking-wide text-muted">Notes</h2>
        <p className="mt-2 whitespace-pre-wrap text-sm">{chemistry.notes || "No notes yet. Use Edit to record voltage and temperature limits."}</p>
      </section>
      <Expandable initiallyOpen={Boolean(read("error"))} closedLabel="Edit" openLabel="Close editor" summary={<span className="text-sm font-medium">Edit this chemistry</span>}>
        <form action={saveChemistryAction} className="grid gap-2">
          <input type="hidden" name="id" value={chemistry.id} />
          <input type="hidden" name="returnTo" value={self} />
          <Field label="Name"><TextInput name="name" defaultValue={chemistry.name} required /></Field>
          <Field label="Notes"><TextArea name="notes" defaultValue={chemistry.notes} rows={5} placeholder="Charge voltage, cutoff, operating temperature..." /></Field>
          <SubmitButton tone="quiet">Save chemistry</SubmitButton>
        </form>
        <ConfirmButton action={deleteChemistryAction} title={`Delete ${chemistry.name}`} body="Deleting removes the catalog entry. Models keep the chemistry name as text." confirmLabel="Delete chemistry" hidden={{ id: chemistry.id, returnTo: self }}>
          Delete chemistry
        </ConfirmButton>
      </Expandable>
      <section>
        <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-muted">
          Models
          {modelsPage.total > 0 ? <span className="ml-2 font-normal normal-case tracking-normal text-muted">({modelsPage.total})</span> : null}
        </h2>
        {usage.models.length === 0 ? <p className="text-sm text-muted">No battery models use this chemistry yet.</p> : (
          <>
            <ul className="divide-y divide-line border border-line bg-panel">
              {modelsPage.rows.map((model) => (
                <li key={model.id}>
                  <Link href={`/batteries#model-${model.id}`} className="grid gap-0.5 px-3 py-2 hover:bg-paper">
                    <span className="font-medium">{[model.manufacturer, model.model].filter(Boolean).join(" ")}</span>
                    <span className="text-xs text-muted">{[model.formFactor, model.nominalVoltageV ? `${model.nominalVoltageV} V` : "", model.nominalCapacityMah ? `${model.nominalCapacityMah} mAh` : ""].filter(Boolean).join(" · ")}</span>
                  </Link>
                </li>
              ))}
            </ul>
            <Pager
              page={modelsPage.page}
              totalPages={modelsPage.totalPages}
              param="modelsPage"
              href={(target) => mergeSearchHref(self, searchParams, { modelsPage: target }, ["modelsPage"])}
            />
          </>
        )}
      </section>
      <section>
        <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-muted">
          Cells
          {cellsPage.total > 0 ? <span className="ml-2 font-normal normal-case tracking-normal text-muted">({cellsPage.total})</span> : null}
        </h2>
        {usage.cells.length === 0 ? <p className="text-sm text-muted">No tracked cells use this chemistry.</p> : (
          <>
            <ul className="divide-y divide-line border border-line bg-panel">
              {cellsPage.rows.map((cell) => (
                <li key={cell.id}>
                  <Link href={`/batteries/${cell.id}`} className="flex items-baseline justify-between gap-3 px-3 py-2 hover:bg-paper">
                    <span className="font-mono text-sm">{cell.code}</span>
                    <span className="text-xs text-muted">{cell.model}</span>
                  </Link>
                </li>
              ))}
            </ul>
            <Pager
              page={cellsPage.page}
              totalPages={cellsPage.totalPages}
              param="cellsPage"
              href={(target) => mergeSearchHref(self, searchParams, { cellsPage: target }, ["cellsPage"])}
            />
          </>
        )}
      </section>
    </div>
  );
}