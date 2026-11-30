import Link from "next/link";
import { FlaskConical, PackagePlus, Plus } from "lucide-react";
import { navGroups, settingsItem } from "@/components/nav-data";
import { buttonClass } from "@/components/styles";
import { getDb } from "@/db/client";
import { formatWhen } from "@/lib/format";
import { listRecentTests, listBatteriesWithLatest } from "@/server/batteries";
import { countComponents } from "@/server/catalog";
import { countLocations, listMovements, listStock } from "@/server/inventory";
import { listProjects, projectCoverage } from "@/server/projects";

export const dynamic = "force-dynamic";

const day = 24 * 60 * 60 * 1000;

export default async function HomePage() {
  const db = await getDb();
  const [componentCount, locationCount, stock, projects, coverage, movements, tests, cells] = await Promise.all([
    countComponents(db),
    countLocations(db),
    listStock(db),
    listProjects(db),
    projectCoverage(db),
    listMovements(db, 5),
    listRecentTests(db, 5),
    listBatteriesWithLatest(db),
  ]);
  const low = stock.filter((lot) => lot.stockLevel !== "ok").length;
  const shortProjects = projects.filter((project) => (coverage.get(project.id)?.shortLines ?? 0) > 0).length;
  const staleCells = cells.filter((cell) => {
    const dates = [cell.analytics.latestVoltage, cell.analytics.latestIr, cell.analytics.latestCapacity]
      .filter((item): item is NonNullable<typeof item> => Boolean(item))
      .map((item) => item.testedAt.getTime());
    const newest = dates.length ? Math.max(...dates) : null;
    return newest === null || Date.now() - newest > 90 * day;
  }).length;
  const attention = [
    { href: "/inventory?level=low", label: "Lots at or below minimum", value: low, warn: low > 0 },
    { href: "/projects", label: "Projects short on required parts", value: shortProjects, warn: shortProjects > 0 },
    { href: "/batteries", label: "Cells with no test in 90 days", value: staleCells, warn: staleCells > 0 },
  ];

  return (
    <div className="grid gap-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Laboratory</h1>
        <p className="mt-1 max-w-3xl text-sm text-muted">
          {componentCount} component models across {locationCount} locations. Catalog parts, count stock, record battery tests, and check project bills of materials.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link href="/catalog/new" className={buttonClass.primary}><Plus className="h-4 w-4" /> Add component</Link>
          <Link href="/inventory" className={buttonClass.quiet}><PackagePlus className="h-4 w-4" /> Receive stock</Link>
          <Link href="/batteries" className={buttonClass.quiet}><FlaskConical className="h-4 w-4" /> Record a test</Link>
        </div>
      </header>

      <section className="grid gap-3 md:grid-cols-3">
        {attention.map((item) => (
          <Link key={item.href} href={item.href} className="rounded-lg border border-line bg-panel px-4 py-3 hover:border-accent">
            <p className={`font-mono text-2xl tabular-nums ${item.warn ? "text-amber" : "text-ink"}`}>{item.value}</p>
            <p className="mt-1 text-sm text-muted">{item.label}</p>
          </Link>
        ))}
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <div>
          <h2 className="mb-2 text-sm font-semibold">Recent movements</h2>
          {movements.length === 0 ? <p className="text-sm text-muted">No stock movements yet.</p> : (
            <ul className="divide-y divide-line overflow-hidden rounded-lg border border-line bg-panel">
              {movements.map((movement) => (
                <li key={movement.id} className="flex items-baseline justify-between gap-3 px-3 py-2 text-sm">
                  <span>
                    <span className="capitalize">{movement.kind}</span> {movement.manufacturerPartNumber || movement.componentName}
                    <span className="text-muted"> · {movement.quantity} {movement.unit}</span>
                  </span>
                  <span className="shrink-0 text-xs text-muted">{formatWhen(movement.createdAt, true)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div>
          <h2 className="mb-2 text-sm font-semibold">Recent tests</h2>
          {tests.length === 0 ? <p className="text-sm text-muted">No battery tests yet.</p> : (
            <ul className="divide-y divide-line overflow-hidden rounded-lg border border-line bg-panel">
              {tests.map((test) => (
                <li key={test.id}>
                  <Link href={`/batteries/${test.batteryId}`} className="flex items-baseline justify-between gap-3 px-3 py-2 text-sm hover:bg-paper">
                    <span className="font-mono">{test.code} <span className="font-sans text-muted">{test.kind.replaceAll("_", " ")}{test.voided ? " · voided" : ""}</span></span>
                    <span className="text-xs text-muted">{formatWhen(test.testedAt, true)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <section className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
        {navGroups.flatMap((group) => group.items).concat(settingsItem).map((item) => {
          const Icon = item.icon;
          return (
            <Link key={item.href} href={item.href} className="flex items-center gap-3 rounded-lg border border-line bg-panel px-3 py-2 hover:border-accent">
              <Icon className="h-4 w-4 text-muted" />
              <span>
                <span className="block text-sm font-medium">{item.label}</span>
                <span className="block text-xs text-muted">{item.hint}</span>
              </span>
            </Link>
          );
        })}
      </section>
    </div>
  );
}
