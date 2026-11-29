import Link from "next/link";
import { notFound } from "next/navigation";
import { getDb } from "@/db/client";
import { DataTable, Field, Notice, PageHeader, SelectInput, TextArea, TextInput } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { searchComponents } from "@/server/catalog";
import { getProject, shortageAmount } from "@/server/projects";
import { removeBomAction, saveBomAction, saveProjectAction } from "../actions";

export const dynamic = "force-dynamic";

export default async function ProjectPage({
  params,
  searchParams,
}: {
  params: { id: string };
  searchParams: Record<string, string | string[] | undefined>;
}) {
  const id = Number(params.id);
  if (!Number.isInteger(id)) notFound();
  const db = await getDb();
  const project = await getProject(db, id);
  if (!project) notFound();
  const components = await searchComponents(db, { q: "", categoryId: null, attributeId: null, value: "", includeArchived: true });
  const notice = typeof searchParams.notice === "string" ? searchParams.notice : undefined;
  const error = typeof searchParams.error === "string" ? searchParams.error : undefined;

  return (
    <div className="grid gap-5">
      <PageHeader title={project.name} actions={<Link href="/projects" className="text-sm text-accent underline">All projects</Link>} />
      <Notice notice={notice} error={error} />
      <form action={saveProjectAction} className="grid gap-3 border border-line bg-panel p-4 md:grid-cols-2">
        <input type="hidden" name="id" value={project.id} />
        <input type="hidden" name="version" value={project.version} />
        <Field label="Name"><TextInput name="name" defaultValue={project.name} required /></Field>
        <Field label="Status">
          <SelectInput name="status" defaultValue={project.status}>
            <option value="planning">Planning</option>
            <option value="active">Active</option>
            <option value="completed">Completed</option>
            <option value="archived">Archived</option>
          </SelectInput>
        </Field>
        <Field label="Summary"><TextArea name="summary" defaultValue={project.summary} rows={2} /></Field>
        <div className="flex items-end"><SubmitButton tone="quiet">Save project</SubmitButton></div>
      </form>
      <DataTable>
        <thead className="bg-paper text-left text-xs uppercase tracking-wide text-muted">
          <tr>
            <th className="px-3 py-2">Part</th>
            <th className="px-3 py-2">Required</th>
            <th className="px-3 py-2">On hand</th>
            <th className="px-3 py-2">Short</th>
            <th className="px-3 py-2">Designators</th>
            <th className="px-3 py-2"></th>
          </tr>
        </thead>
        <tbody>
          {project.lines.map((line) => (
            <tr key={line.id} className="border-t border-line align-top">
              <td className="px-3 py-2">
                <Link href={`/catalog/${line.componentId}`} className="font-mono text-xs text-accent underline">{line.manufacturerPartNumber || "—"}</Link>
                <div>{line.componentName}</div>
              </td>
              <td className="px-3 py-2 font-mono">{line.quantityRequired}</td>
              <td className="px-3 py-2 font-mono">{line.onHand}</td>
              <td className={`px-3 py-2 font-mono ${line.shortfall ? "text-danger" : "text-ok"}`}>{shortageAmount(line.quantityRequired, line.onHand)}</td>
              <td className="px-3 py-2">
                <form action={saveBomAction} className="grid gap-2">
                  <input type="hidden" name="id" value={line.id} />
                  <input type="hidden" name="projectId" value={project.id} />
                  <input type="hidden" name="componentId" value={line.componentId} />
                  <input type="hidden" name="version" value={line.version} />
                  <input type="hidden" name="quantityRequired" value={line.quantityRequired} />
                  <TextInput name="referenceDesignators" defaultValue={line.referenceDesignators} />
                  <TextInput name="notes" defaultValue={line.notes} placeholder="Notes" />
                  <SubmitButton tone="quiet">Update line</SubmitButton>
                </form>
              </td>
              <td className="px-3 py-2">
                <form action={removeBomAction} className="grid gap-2">
                  <input type="hidden" name="id" value={line.id} />
                  <input type="hidden" name="projectId" value={project.id} />
                  <label className="flex items-center gap-1 text-xs"><input type="checkbox" name="confirm" value="yes" /> Confirm</label>
                  <SubmitButton tone="danger">Remove</SubmitButton>
                </form>
              </td>
            </tr>
          ))}
        </tbody>
      </DataTable>
      <form action={saveBomAction} className="grid gap-3 border border-line bg-panel p-4 md:grid-cols-2">
        <h2 className="md:col-span-2 text-sm font-semibold uppercase tracking-wide text-muted">Add a BOM line</h2>
        <input type="hidden" name="projectId" value={project.id} />
        <Field label="Component">
          <SelectInput name="componentId" required defaultValue="">
            <option value="" disabled>Choose a part</option>
            {components.map((component) => (
              <option key={component.id} value={component.id}>{component.manufacturerPartNumber || component.name}</option>
            ))}
          </SelectInput>
        </Field>
        <Field label="Quantity required"><TextInput name="quantityRequired" required inputMode="decimal" className="font-mono" /></Field>
        <Field label="Reference designators"><TextInput name="referenceDesignators" placeholder="R1, R2" /></Field>
        <Field label="Notes"><TextInput name="notes" /></Field>
        <SubmitButton>Add line</SubmitButton>
      </form>
    </div>
  );
}
