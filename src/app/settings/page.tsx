import Link from "next/link";
import { Disclosure, Notice, PageHeader } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { ImportForm } from "@/components/import-form";
import { BackupSlots } from "@/components/backup-slots";
import { listBackupSlots } from "@/db/lab-backup";
import { logoutAction } from "@/app/login/actions";
import { labPassword } from "@/server/access";

export const dynamic = "force-dynamic";

const exports = [
  ["snapshot", "JSON snapshot", "The whole lab: catalog, images, packages, stock, history, cells, tests, and projects."],
  ["components", "Components CSV", "Component models for a spreadsheet."],
  ["stock", "Stock CSV", "Current quantity in each location."],
  ["batteries", "Cells CSV", "Individually tracked cells."],
  ["tests", "Tests CSV", "Battery test history, including voided rows."],
  ["projects", "Projects CSV", "Projects and BOM lines."],
];

export default function SettingsPage({
  searchParams,
}: {
  searchParams: Record<string, string | string[] | undefined>;
}) {
  const notice = typeof searchParams.notice === "string" ? searchParams.notice : undefined;
  const error = typeof searchParams.error === "string" ? searchParams.error : undefined;
  const slots = listBackupSlots();
  return (
    <div className="grid gap-5">
      <PageHeader
        title="Settings and data"
        lede="Download a copy of the lab and bring data back in. The downloaded snapshot is the backup you keep outside this application."
        crumbs={[{ href: "/", label: "Laboratory" }, { label: "Settings" }]}
      />
      <Notice notice={notice} error={error} />
      <section id="export" className="border border-line bg-panel">
        <h2 className="border-b border-line px-4 py-3 text-sm font-semibold uppercase tracking-wide text-muted">Export</h2>
        <ul className="divide-y divide-line">
          {exports.map(([kind, label, detail]) => (
            <li key={kind} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
              <div>
                <p className="text-sm font-medium">{label}</p>
                <p className="text-xs text-muted">{detail}</p>
              </div>
              <Link href={`/export/${kind}`} className="rounded border border-line px-3 py-1.5 text-sm">
                Download
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <BackupSlots slots={slots} />
      <ImportForm />
      {labPassword() ? (
        <form action={logoutAction}>
          <SubmitButton tone="quiet">Sign out</SubmitButton>
        </form>
      ) : null}
      <Disclosure title="What is protected">
        <ul className="list-disc space-y-1 pl-5 text-sm text-muted">
          <li>Stock movements cannot be edited or deleted. Quantity changes are new movements.</li>
          <li>Battery test numbers cannot be edited. A bad reading is voided, and the original numbers stay.</li>
          <li>Cells with tests, and component models referenced by stock or a BOM, cannot be deleted. Archive them instead.</li>
          <li>
            Applying a JSON snapshot replaces the lab. Records that are not in the file are deleted. CSV imports still add or update rows.
            Before apply, the app writes the current lab into the next rotating slot in <code className="text-xs">lab-backups/</code>, then
            re-applies curated text and package sync after a snapshot import.
            Automatic backups overwrite <code className="text-xs">slot-1.json</code> … <code className="text-xs">slot-3.json</code> on a
            timer and after edits. Restore is manual in the section above — nothing reloads on startup by itself.
          </li>
        </ul>
      </Disclosure>
    </div>
  );
}
