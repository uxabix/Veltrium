import type { ReactNode } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from "lucide-react";

export function Pager({
  page,
  totalPages,
  href,
}: {
  page: number;
  totalPages: number;
  href: (page: number) => string;
}) {
  if (totalPages <= 1) return null;
  const sample = href(Math.min(page, totalPages));
  const hashAt = sample.indexOf("#");
  const hash = hashAt >= 0 ? sample.slice(hashAt) : "";
  const bare = hashAt >= 0 ? sample.slice(0, hashAt) : sample;
  const queryAt = bare.indexOf("?");
  const path = queryAt >= 0 ? bare.slice(0, queryAt) : bare;
  const params = new URLSearchParams(queryAt >= 0 ? bare.slice(queryAt + 1) : "");
  params.delete("page");
  const hidden = [...params.entries()];

  return (
    <nav className="mt-4 flex flex-wrap items-center justify-between gap-2 text-sm" aria-label="Pagination">
      <form action={`${path}${hash}`} method="get" className="flex items-center gap-2">
        {hidden.map(([name, value]) => (
          <input key={`${name}-${value}`} type="hidden" name={name} value={value} />
        ))}
        <label className="text-xs text-muted">Page</label>
        <input
          name="page"
          inputMode="numeric"
          min={1}
          max={totalPages}
          defaultValue={page}
          required
          className="w-14 rounded-md border border-line bg-panel px-2 py-1 text-center text-xs"
          aria-label="Page number"
        />
        <span className="text-xs text-muted">of {totalPages}</span>
        <button type="submit" className="rounded-md border border-line bg-panel px-2 py-1 text-xs">Go</button>
      </form>
      <div className="flex flex-wrap gap-2">
        <PageLink href={href(1)} disabled={page <= 1} label="First"><ChevronsLeft className="h-3.5 w-3.5" /> First</PageLink>
        <PageLink href={href(page - 1)} disabled={page <= 1} label="Previous"><ChevronLeft className="h-3.5 w-3.5" /> Previous</PageLink>
        <PageLink href={href(page + 1)} disabled={page >= totalPages} label="Next">Next <ChevronRight className="h-3.5 w-3.5" /></PageLink>
        <PageLink href={href(totalPages)} disabled={page >= totalPages} label="Last">Last <ChevronsRight className="h-3.5 w-3.5" /></PageLink>
      </div>
    </nav>
  );
}

function PageLink({
  href,
  disabled,
  label,
  children,
}: {
  href: string;
  disabled: boolean;
  label: string;
  children: ReactNode;
}) {
  if (disabled) {
    return <span className="inline-flex items-center gap-1 rounded-md border border-line px-3 py-1 text-xs text-muted" aria-disabled="true">{children}</span>;
  }
  return (
    <Link href={href} aria-label={label} className="inline-flex items-center gap-1 rounded-md border border-line bg-panel px-3 py-1 text-xs">
      {children}
    </Link>
  );
}
