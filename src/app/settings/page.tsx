import Link from "next/link";
import { Notice, PageHeader } from "@/components/ui";
import { ImportForm } from "@/components/import-form";

export const dynamic = "force-dynamic";

const exports = [
  ["snapshot", "JSON snapshot", "Full catalog, current stock balances, cells, tests, and projects."],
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
  return (
    <div className="grid gap-5">
      <PageHeader
        title="Settings and data"
        lede="Download a copy of the lab and bring data back in. The downloaded snapshot is the backup you keep outside this application. Cursor does not document direct database dumps or point-in-time recovery."
      />
      <Notice notice={notice} error={error} />
      <section className="border border-line bg-panel">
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
      <ImportForm />
      <section className="border border-line bg-panel p-4 text-sm text-muted">
        <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide">What is protected</h2>
        <ul className="list-disc space-y-1 pl-5">
          <li>Stock movements cannot be edited or deleted. Quantity changes are new movements.</li>
          <li>Battery test numbers cannot be edited. A bad reading is voided, and the original numbers stay.</li>
          <li>Cells with tests, and component models referenced by stock or a BOM, cannot be deleted. Archive them instead.</li>
          <li>Applying a snapshot adds stock receipts. It does not replace quantities or overwrite an existing test.</li>
        </ul>
      </section>
    </div>
  );
}
