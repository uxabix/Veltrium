import type { LucideIcon } from "lucide-react";
import {
  Battery,
  BatteryCharging,
  Box,
  Cpu,
  FlaskConical,
  FolderKanban,
  Gauge,
  Search,
  Settings,
  SlidersHorizontal,
  Warehouse,
} from "lucide-react";

export type NavItem = { href: string; label: string; icon: LucideIcon; hint: string };

export const navGroups: { label: string; items: NavItem[] }[] = [
  {
    label: "Parts",
    items: [
      { href: "/catalog", label: "Catalog", icon: Cpu, hint: "Component models" },
      { href: "/finder", label: "Finder", icon: Search, hint: "Search by ratings" },
    ],
  },
  {
    label: "Stock",
    items: [{ href: "/inventory", label: "Inventory", icon: Warehouse, hint: "Locations and quantities" }],
  },
  {
    label: "Lab",
    items: [
      { href: "/batteries", label: "Cells", icon: BatteryCharging, hint: "Cells, models, and tests" },
      { href: "/instruments", label: "Instruments", icon: Gauge, hint: "Meters and loads" },
    ],
  },
  {
    label: "Work",
    items: [{ href: "/projects", label: "Projects", icon: FolderKanban, hint: "Bills of materials" }],
  },
  {
    label: "Reference",
    items: [
      { href: "/packages", label: "Packages", icon: Box, hint: "Component footprints" },
      { href: "/battery-packages", label: "Cell formats", icon: Battery, hint: "Cell sizes" },
      { href: "/chemistries", label: "Chemistries", icon: FlaskConical, hint: "Voltage and temperature notes" },
      { href: "/catalog/attributes", label: "Specifications", icon: SlidersHorizontal, hint: "Attributes and categories" },
    ],
  },
  {
    label: "Application",
    items: [{ href: "/settings", label: "Settings", icon: Settings, hint: "Export, import, and backups" }],
  },
];

export function navActive(href: string, pathname: string) {
  if (href === "/catalog") {
    return pathname === "/catalog" || (pathname.startsWith("/catalog/") && !pathname.startsWith("/catalog/attributes"));
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}
