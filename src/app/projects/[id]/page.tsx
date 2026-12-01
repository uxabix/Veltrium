import Link from "next/link";
import { notFound } from "next/navigation";
import { getDb } from "@/db/client";
import { PartPicker } from "@/components/part-picker";
import { ConfirmButton } from "@/components/overlays";
import { DataTable, Disclosure, Field, Notice, PageHeader, SelectInput, StatusBadge, TextArea, TextInput } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { backCrumb, withFrom } from "@/lib/paging";
import { formatWhen } from "@/lib/format";
import { searchComponents } from "@/server/catalog";
import { getProject, shortageAmount } from "@/server/projects";
import { addImageAction, allocateAction, consumeAction, releaseAction, removeBomAction, removeImageAction, saveBomAction, saveProjectAction } from "../actions";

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
      <PageHeader
        title={project.name}
        lede={project.assemblies === null ? "Add a required BOM line to calculate how many assemblies you can build." : "Optional parts are not required for this count."}
        crumbs={[backCrumb("Projects", "/projects", searchParams.from), { label: project.name }]}
        actions={
          <div className="text-right">
            <p className="font-mono text-3xl tabular-nums">{project.assemblies === null ? "—" : project.assemblies}</p>
            <p className="text-xs text-muted">can build</p>
          </div>
        }
      />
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
        <Field label="Started"><TextInput name="startedOn" type="date" defaultValue={project.startedOn ?? ""} /></Field>
        <Field label="Due"><TextInput name="dueOn" type="date" defaultValue={project.dueOn ?? ""} /></Field>
        <Field label="Description"><TextArea name="summary" defaultValue={project.summary} rows={2} /></Field>
        <Field label="Notes"><TextArea name="notes" defaultValue={project.notes} rows={2} /></Field>
        <div className="flex items-end"><SubmitButton tone="quiet">Save project</SubmitButton></div>
      </form>

      <section className="border border-line bg-panel p-4">
        <h2 className="mb-3 text-sm font-semibold">Images</h2>
        {project.images.length === 0 ? <p className="mb-3 text-sm text-muted">No images yet. Use an https URL. Files are not stored on the server.</p> : (
          <ul className="mb-3 flex flex-wrap gap-3">
            {project.images.map((image) => (
              <li key={image.id} className="w-36 border border-line p-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={image.url} alt={image.caption || project.name} className="h-24 w-full bg-well object-contain" />
                <p className="mt-1 text-xs">{image.caption || "Untitled"}</p>
                <ConfirmButton action={removeImageAction} title="Remove image" body="The image URL is removed from this project." confirmLabel="Remove image" hidden={{ projectId: project.id, imageId: image.id }} tone="quiet">
                  Remove
                </ConfirmButton>
              </li>
            ))}
          </ul>
        )}
        <form action={addImageAction} className="grid gap-3 md:grid-cols-3">
          <input type="hidden" name="projectId" value={project.id} />
          <Field label="Image URL"><TextInput name="url" type="url" required placeholder="https://" /></Field>
          <Field label="Caption"><TextInput name="caption" /></Field>
          <div className="flex items-end"><SubmitButton tone="quiet">Add image</SubmitButton></div>
        </form>
      </section>

      <DataTable>
        <thead className="bg-paper text-left text-xs uppercase tracking-wide text-muted">
          <tr>
            <th className="px-3 py-2">Part</th>
            <th className="px-3 py-2">Required</th>
            <th className="px-3 py-2">On hand</th>
            <th className="px-3 py-2">Reserved here</th>
            <th className="px-3 py-2">Available</th>
            <th className="px-3 py-2">Short</th>
            <th className="px-3 py-2">Stock actions</th>
          </tr>
        </thead>
        <tbody>
          {project.lines.map((line) => (
            <tr key={line.id} className="border-t border-line align-top">
              <td className="px-3 py-2">
                <Link href={withFrom(`/catalog/${line.componentId}`, typeof searchParams.from === "string" ? `/projects/${project.id}?from=${encodeURIComponent(searchParams.from)}` : `/projects/${project.id}`)} className="font-mono text-xs text-accent underline">{line.manufacturerPartNumber || "—"}</Link>
                <div>{line.componentName}</div>
                <div className="text-xs text-muted">{[line.partValue, line.footprint, line.referenceDesignators].filter(Boolean).join(" · ") || "No value, footprint, or designators"}</div>
                {line.optional ? <StatusBadge value="planning" label="Optional" /> : null}
              </td>
              <td className="px-3 py-2 font-mono">{line.quantityRequired}</td>
              <td className="px-3 py-2 font-mono">{line.onHand}</td>
              <td className="px-3 py-2 font-mono">{line.reservedHere}</td>
              <td className="px-3 py-2 font-mono">{line.available}</td>
              <td className={`px-3 py-2 font-mono ${line.shortfall ? "text-danger" : "text-ok"}`}>
                {line.optional && line.shortfall ? `${shortageAmount(line.quantityRequired, line.available)} optional` : shortageAmount(line.quantityRequired, line.available)}
              </td>
              <td className="px-3 py-2" data-label="Stock actions">
                <Disclosure title="Reserve, consume, edit">
                <form action={allocateAction} className="mb-2 flex flex-wrap gap-2">
                  <input type="hidden" name="projectId" value={project.id} />
                  <input type="hidden" name="componentId" value={line.componentId} />
                  <input type="hidden" name="bomLineId" value={line.id} />
                  <TextInput name="quantity" placeholder="Reserve" className="max-w-[6rem] font-mono" />
                  <SubmitButton tone="quiet">Reserve</SubmitButton>
                </form>
                <form action={releaseAction} className="mb-2 flex flex-wrap gap-2">
                  <input type="hidden" name="projectId" value={project.id} />
                  <input type="hidden" name="componentId" value={line.componentId} />
                  <input type="hidden" name="bomLineId" value={line.id} />
                  <TextInput name="quantity" placeholder="Release" className="max-w-[6rem] font-mono" />
                  <SubmitButton tone="quiet">Release</SubmitButton>
                </form>
                <form action={consumeAction} className="mb-2 grid gap-2">
                  <input type="hidden" name="projectId" value={project.id} />
                  <input type="hidden" name="componentId" value={line.componentId} />
                  <input type="hidden" name="bomLineId" value={line.id} />
                  <SelectInput name="locationId" defaultValue={line.locations[0]?.id ? String(line.locations[0].id) : ""}>
                    <option value="">Location</option>
                    {line.locations.map((location) => (
                      <option key={location.id} value={location.id}>{location.path} ({location.quantity} {location.unit})</option>
                    ))}
                  </SelectInput>
                  <div className="flex gap-2">
                    <TextInput name="quantity" placeholder="Consume" className="max-w-[6rem] font-mono" />
                    <SubmitButton>Consume</SubmitButton>
                  </div>
                </form>
                <form action={saveBomAction} className="grid gap-2 border-t border-line pt-2">
                  <input type="hidden" name="id" value={line.id} />
                  <input type="hidden" name="projectId" value={project.id} />
                  <input type="hidden" name="componentId" value={line.componentId} />
                  <input type="hidden" name="version" value={line.version} />
                  <TextInput name="quantityRequired" defaultValue={line.quantityRequired} className="font-mono" />
                  <TextInput name="partValue" defaultValue={line.partValue} placeholder="Value" />
                  <TextInput name="footprint" defaultValue={line.footprint} placeholder="Footprint" />
                  <TextInput name="referenceDesignators" defaultValue={line.referenceDesignators} placeholder="R1, R2" />
                  <TextInput name="notes" defaultValue={line.notes} placeholder="Notes" />
                  <label className="flex items-center gap-2 text-xs"><input type="checkbox" name="optional" value="yes" defaultChecked={line.optional} /> Optional</label>
                  <SubmitButton tone="quiet">Update line</SubmitButton>
                </form>
                <ConfirmButton action={removeBomAction} title="Remove BOM line" body="Reserved stock for this line should be released before the line disappears from the build count." confirmLabel="Remove line" hidden={{ id: line.id, projectId: project.id }} tone="quiet">
                  Remove line
                </ConfirmButton>
                </Disclosure>
              </td>
            </tr>
          ))}
        </tbody>
      </DataTable>
      <form action={saveBomAction} className="grid gap-3 border border-line bg-panel p-4 md:grid-cols-2">
        <h2 className="text-sm font-semibold md:col-span-2">Add a BOM line</h2>
        <p className="md:col-span-2 text-xs text-muted">Value and footprint match the KiCad BOM columns a later import can fill. Reference designators stay on the line.</p>
        <input type="hidden" name="projectId" value={project.id} />
        <Field label="Component" required>
          <PartPicker name="componentId" required parts={components.map((component) => ({ id: component.id, label: component.manufacturerPartNumber || component.name, detail: component.name }))} />
        </Field>
        <Field label="Quantity per assembly"><TextInput name="quantityRequired" required inputMode="decimal" className="font-mono" /></Field>
        <Field label="Value"><TextInput name="partValue" placeholder="10k" /></Field>
        <Field label="Footprint"><TextInput name="footprint" placeholder="Resistor_SMD:R_0805" /></Field>
        <Field label="Reference designators"><TextInput name="referenceDesignators" placeholder="R1, R2" /></Field>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="optional" value="yes" /> Optional, does not limit assemblies</label>
        <SubmitButton>Add line</SubmitButton>
      </form>
      <section>
        <h2 className="mb-2 text-sm font-semibold">Material log</h2>
        {project.events.length === 0 ? <p className="text-sm text-muted">Nothing has been reserved or consumed yet.</p> : (
          <DataTable>
            <thead className="bg-paper text-left text-xs uppercase tracking-wide text-muted">
              <tr>
                <th className="px-3 py-2">When</th>
                <th className="px-3 py-2">Kind</th>
                <th className="px-3 py-2">Quantity</th>
                <th className="px-3 py-2">Note</th>
              </tr>
            </thead>
            <tbody>
              {project.events.map((event) => (
                <tr key={event.id} className="border-t border-line">
                  <td className="px-3 py-2 text-xs">{formatWhen(event.createdAt, true)}</td>
                  <td className="px-3 py-2 capitalize">{event.kind} · {event.manufacturerPartNumber || event.componentName || "Part"}</td>
                  <td className="px-3 py-2 font-mono">{event.quantity}</td>
                  <td className="px-3 py-2 text-xs">{event.note || "—"}</td>
                </tr>
              ))}
            </tbody>
          </DataTable>
        )}
      </section>
    </div>
  );
}
