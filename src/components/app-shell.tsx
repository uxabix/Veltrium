"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu } from "lucide-react";
import { GlobalSearch } from "@/components/global-search";
import { Nav } from "@/components/nav";
import { ThemeToggle } from "@/components/theme-toggle";
import { UiScale } from "@/components/ui-scale";
import { buttonClass } from "@/components/styles";

export function AppShell({ lowStock, children }: { lowStock: number; children: React.ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  if (pathname === "/login") {
    return <main className="mx-auto min-h-screen max-w-sm px-4 py-16">{children}</main>;
  }

  return (
    <div className="min-h-screen md:flex">
      {open ? <button type="button" aria-label="Close menu" className="fixed inset-0 z-30 bg-black/40 md:hidden" onClick={() => setOpen(false)} /> : null}
      <Nav lowStock={lowStock} open={open} />
      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-line bg-panel px-3 py-2">
          <button type="button" className={`${buttonClass.ghost} md:hidden`} aria-label="Open menu" onClick={() => setOpen(true)}>
            <Menu className="h-4 w-4" />
          </button>
          <Link href="/" className="shrink-0 text-sm font-semibold tracking-wide">
            Veltrium
          </Link>
          <GlobalSearch />
          <UiScale />
          <ThemeToggle />
        </header>
        <main className="min-w-0 px-4 py-5 md:px-6">{children}</main>
      </div>
    </div>
  );
}
