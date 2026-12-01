import type { SearchHit } from "@/server/search";

const commands: { href: string; title: string; detail: string; keywords: string }[] = [
  { href: "/catalog", title: "Catalog", detail: "Open the component catalog", keywords: "catalog components parts models" },
  { href: "/catalog/new", title: "Add component", detail: "Create a component model", keywords: "catalog add new component part" },
  { href: "/finder", title: "Finder", detail: "Search parts by ratings", keywords: "finder search specifications ratings" },
  { href: "/inventory", title: "Inventory", detail: "Locations and quantities", keywords: "inventory stock locations quantities receive" },
  { href: "/batteries", title: "Cells", detail: "Battery cells, models, and tests", keywords: "cells batteries tests lab" },
  { href: "/instruments", title: "Instruments", detail: "Meters and loads", keywords: "instruments meters equipment" },
  { href: "/projects", title: "Projects", detail: "Bills of materials", keywords: "projects bom work" },
  { href: "/packages", title: "Packages", detail: "Component package library", keywords: "packages footprints ic cases" },
  { href: "/battery-packages", title: "Cell formats", detail: "Battery sizes", keywords: "cell formats battery packages sizes 18650" },
  { href: "/chemistries", title: "Chemistries", detail: "Cell chemistry notes", keywords: "chemistries lithium chemistry" },
  { href: "/catalog/attributes", title: "Specifications", detail: "Attributes and categories", keywords: "specifications attributes categories" },
  { href: "/settings", title: "Settings", detail: "Export, import, and backups", keywords: "settings preferences backup" },
  { href: "/settings#export", title: "Export snapshot", detail: "Download the whole lab as JSON", keywords: "snapshot export download backup json settings" },
  { href: "/settings#import", title: "Import snapshot", detail: "Replace the lab from a JSON snapshot", keywords: "snapshot import replace restore upload json settings" },
];

export function matchAppCommands(query: string): SearchHit[] {
  const tokens = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return [];
  return commands
    .filter((command) => {
      const haystack = `${command.title} ${command.detail} ${command.keywords}`.toLowerCase();
      return tokens.every((token) => haystack.includes(token));
    })
    .map((command) => ({ kind: "Page", title: command.title, detail: command.detail, href: command.href }));
}
