"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { GlobalSearch } from "@/components/global-search";

const links = [
  { href: "/catalog", label: "Catalog" },
  { href: "/finder", label: "Finder" },
  { href: "/packages", label: "Packages" },
  { href: "/battery-packages", label: "Battery packages" },
  { href: "/chemistries", label: "Chemistries" },
  { href: "/inventory", label: "Inventory" },
  { href: "/batteries", label: "Battery lab" },
  { href: "/instruments", label: "Instruments" },
  { href: "/projects", label: "Projects" },
  { href: "/settings", label: "Settings" },
];

export function Nav() {
  const pathname = usePathname();
  return (
    <nav className="border-b border-line bg-panel md:w-56 md:border-b-0 md:border-r">
      <GlobalSearch />
      <div className="flex gap-1 overflow-x-auto px-3 py-2 md:flex-col md:overflow-visible md:py-3">
      {links.map((link) => {
        const active =
          link.href === "/batteries"
            ? pathname === "/batteries" || (pathname.startsWith("/batteries/") && !pathname.startsWith("/instruments"))
            : pathname === link.href || pathname.startsWith(`${link.href}/`);
        return (
          <Link
            key={link.href}
            href={link.href}
            className={`whitespace-nowrap rounded px-3 py-2 text-sm ${active ? "bg-accent text-white" : "text-ink hover:bg-paper"}`}
          >
            {link.label}
          </Link>
        );
      })}
      </div>
    </nav>
  );
}
