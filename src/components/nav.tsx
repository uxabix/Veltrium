"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { navActive, navGroups, settingsItem } from "@/components/nav-data";

export function Nav({ lowStock, open }: { lowStock: number; open: boolean }) {
  const pathname = usePathname();
  const Icon = settingsItem.icon;
  return (
    <nav className={`${open ? "flex" : "hidden"} fixed inset-y-0 left-0 z-40 w-60 flex-col border-r border-line bg-panel md:static md:flex`}>
      <div className="flex-1 overflow-y-auto px-2 py-3">
        {navGroups.map((group) => (
          <div key={group.label} className="mb-3">
            <p className="px-3 pb-1 text-xs font-medium text-muted">{group.label}</p>
            {group.items.map((item) => {
              const ItemIcon = item.icon;
              const active = navActive(item.href, pathname);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`mb-0.5 flex items-center gap-2 rounded-md px-3 py-2 text-sm ${active ? "bg-accent text-white" : "text-ink hover:bg-paper"}`}
                >
                  <ItemIcon className="h-4 w-4 shrink-0" />
                  <span className="min-w-0 flex-1 truncate">{item.label}</span>
                  {item.href === "/inventory" && lowStock > 0 ? (
                    <span className={`rounded-full px-1.5 text-xs ${active ? "bg-white/20" : "bg-amber-100 text-amber"}`}>{lowStock}</span>
                  ) : null}
                </Link>
              );
            })}
          </div>
        ))}
      </div>
      <div className="border-t border-line p-2">
        <Link
          href={settingsItem.href}
          className={`flex items-center gap-2 rounded-md px-3 py-2 text-sm ${navActive(settingsItem.href, pathname) ? "bg-accent text-white" : "text-ink hover:bg-paper"}`}
        >
          <Icon className="h-4 w-4" />
          {settingsItem.label}
        </Link>
      </div>
    </nav>
  );
}
