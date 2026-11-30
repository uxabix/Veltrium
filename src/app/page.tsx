import Link from "next/link";
import { getDb } from "@/db/client";
import { countComponents } from "@/server/catalog";
import { countLocations, listStock } from "@/server/inventory";
import { listBatteries, listInstruments } from "@/server/batteries";
import { listProjects } from "@/server/projects";
import { listChemistries } from "@/server/chemistries";
import { listPackageProfiles } from "@/server/packages";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const db = await getDb();
  const [componentCount, locationCount, stock, cells, projects, packages, instruments, chemistries] = await Promise.all([
    countComponents(db),
    countLocations(db),
    listStock(db),
    listBatteries(db),
    listProjects(db),
    listPackageProfiles(db),
    listInstruments(db),
    listChemistries(db),
  ]);
  const low = stock.filter((lot) => lot.stockLevel !== "ok").length;
  const cards = [
    ["Catalog", "/catalog", `${componentCount} component models`],
    ["Finder", "/finder", "Compare parts by rating"],
    ["Packages", "/packages", `${packages.filter((item) => item.kind === "component").length} component footprints`],
    ["Battery packages", "/battery-packages", `${packages.filter((item) => item.kind === "battery").length} cell formats`],
    ["Chemistries", "/chemistries", `${chemistries.length} battery chemistries`],
    ["Inventory", "/inventory", `${locationCount} locations, ${low} lots at or below minimum`],
    ["Battery lab", "/batteries", `${cells.length} tracked cells`],
    ["Instruments", "/instruments", `${instruments.length} meters and loads`],
    ["Projects", "/projects", `${projects.length} projects`],
    ["Settings", "/settings", "Export, import, and backups"],
  ];
  return (
    <div>
      <h1 className="text-xl font-semibold">Laboratory</h1>
      <p className="mt-1 text-sm text-muted">Catalog parts, count stock, record battery tests, and check project bills of materials.</p>
      <ul className="mt-5 grid gap-3 sm:grid-cols-2">
        {cards.map(([title, href, detail]) => (
          <li key={href}>
            <Link href={href} className="block border border-line bg-panel px-4 py-3 hover:border-accent">
              <span className="font-medium">{title}</span>
              <span className="mt-1 block text-sm text-muted">{detail}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
