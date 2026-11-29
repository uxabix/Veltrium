"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/catalog", label: "Catalog" },
  { href: "/packages", label: "Packages" },
  { href: "/battery-packages", label: "Battery packages" },
  { href: "/inventory", label: "Inventory" },
  { href: "/batteries", label: "Battery lab" },
  { href: "/instruments", label: "Instruments" },
  { href: "/projects", label: "Projects" },
  { href: "/settings", label: "Settings" },
];

export function Nav() {
  const pathname = usePathname();
  return (
    <nav className="flex gap-1 overflow-x-auto border-b border-line bg-panel px-3 py-2 md:w-52 md:flex-col md:border-b-0 md:border-r md:py-4">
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
    </nav>
  );
}
