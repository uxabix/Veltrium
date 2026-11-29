import Link from "next/link";
import { getDb } from "@/db/client";
import { DataTable, EmptyState, Field, Notice, PageHeader, SelectInput, TextArea, TextInput } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { listProjects, projectCoverage } from "@/server/projects";
import { saveProjectAction } from "./actions";

export const dynamic = "force-dynamic";

export default async function ProjectsPage({
  searchParams,
}: {
  searchParams: Record<string, string | string[] | undefined>;
}) {
  const db = await getDb();
  const [projects, coverage] = await Promise.all([listProjects(db), projectCoverage(db)]);
  const notice = typeof searchParams.notice === "string" ? searchParams.notice : undefined;
  const error = typeof searchParams.error === "string" ? searchParams.error : undefined;
  return (
    <div className="grid gap-5">
      <PageHeader title="Projects" lede="Bills of materials, reserved stock, and how many assemblies the free inventory can build. Optional lines are excluded from that count." />
      <Notice notice={notice} error={error} />
      {projects.length === 0 ? (
        <EmptyState>No projects yet.</EmptyState>
      ) : (
        <DataTable>
          <thead className="bg-paper text-left text-xs uppercase tracking-wide text-muted">
            <tr>
              <th className="px-3 py-2">Project</th>
              <th className="px-3 py-2">Status</th>
              <th className="px-3 py-2">Dates</th>
              <th className="px-3 py-2">Can build</th>
              <th className="px-3 py-2">BOM</th>
            </tr>
          </thead>
          <tbody>
            {projects.map((project) => {
              const counts = coverage.get(project.id) ?? { lines: 0, shortLines: 0, assemblies: null };
              return (
                <tr key={project.id} className="border-t border-line">
                  <td className="px-3 py-2">
                    <Link href={`/projects/${project.id}`} className="text-accent underline">{project.name}</Link>
                    <div className="text-xs text-muted">{project.summary}</div>
                  </td>
                  <td className="px-3 py-2 capitalize">{project.status}</td>
                  <td className="px-3 py-2 font-mono text-xs">{project.startedOn ?? "—"} → {project.dueOn ?? "—"}</td>
                  <td className="px-3 py-2 font-mono">{counts.assemblies === null ? "—" : counts.assemblies}</td>
                  <td className="px-3 py-2">{counts.lines} lines, {counts.shortLines} required lines short</td>
                </tr>
              );
            })}
          </tbody>
        </DataTable>
      )}
      <form action={saveProjectAction} className="grid gap-3 border border-line bg-panel p-4 md:grid-cols-2">
        <h2 className="md:col-span-2 text-sm font-semibold uppercase tracking-wide text-muted">New project</h2>
        <Field label="Name"><TextInput name="name" required /></Field>
        <Field label="Status">
          <SelectInput name="status" defaultValue="planning">
            <option value="planning">Planning</option>
            <option value="active">Active</option>
            <option value="completed">Completed</option>
            <option value="archived">Archived</option>
          </SelectInput>
        </Field>
        <Field label="Description"><TextArea name="summary" rows={2} /></Field>
        <Field label="Notes"><TextArea name="notes" rows={2} /></Field>
        <Field label="Started"><TextInput name="startedOn" type="date" /></Field>
        <Field label="Due"><TextInput name="dueOn" type="date" /></Field>
        <div className="flex items-end"><SubmitButton>Create project</SubmitButton></div>
      </form>
    </div>
  );
}
