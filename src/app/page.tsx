import Link from "next/link";
import { getDb } from "@/db/client";
import { countComponents } from "@/server/catalog";
import { countLocations, listStock } from "@/server/inventory";
import { listBatteries } from "@/server/batteries";
import { listProjects } from "@/server/projects";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const db = await getDb();
  const [componentCount, locationCount, stock, cells, projects] = await Promise.all([
    countComponents(db),
    countLocations(db),
    listStock(db),
    listBatteries(db),
    listProjects(db),
  ]);
  const low = stock.filter((lot) => lot.stockLevel !== "ok").length;
  const cards = [
    ["Catalog", "/catalog", `${componentCount} component models`],
    ["Inventory", "/inventory", `${locationCount} locations, ${low} lots at or below minimum`],
    ["Battery lab", "/batteries", `${cells.length} tracked cells`],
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
