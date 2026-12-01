import type { ReactNode } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from "lucide-react";
import { PagerJump } from "@/components/pager-jump";

function parsePagerForm(hrefSample: string, param: string) {
  const hashAt = hrefSample.indexOf("#");
  const hash = hashAt >= 0 ? hrefSample.slice(hashAt) : "";
  const bare = hashAt >= 0 ? hrefSample.slice(0, hashAt) : hrefSample;
  const queryAt = bare.indexOf("?");
  const path = queryAt >= 0 ? bare.slice(0, queryAt) : bare;
  const params = new URLSearchParams(queryAt >= 0 ? bare.slice(queryAt + 1) : "");
  params.delete(param);
  const hiddenFields = [...params.entries()].map(([name, value]) => ({ name, value }));
  return { formAction: `${path}${hash}`, hiddenFields };
}

export function Pager({
  page,
  totalPages,
  href,
  param = "page",
}: {
  page: number;
  totalPages: number;
  href: (page: number) => string;
  /** Query key used for this pager when several lists share one detail page. */
  param?: string;
}) {
  if (totalPages <= 1) return null;
  const current = Math.min(page, totalPages);
  const { formAction, hiddenFields } = parsePagerForm(href(current), param);
  const inputId = `${param}-jump`;

  return (
    <nav className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm" aria-label="Pagination">
      <PagerJump
        page={page}
        totalPages={totalPages}
        param={param}
        formAction={formAction}
        hiddenFields={hiddenFields}
        inputId={inputId}
      />
      <div className="flex flex-wrap items-center gap-2">
        <PageLink href={href(1)} disabled={page <= 1} label="First">
          <ChevronsLeft className="h-3.5 w-3.5" /> First
        </PageLink>
        <PageLink href={href(page - 1)} disabled={page <= 1} label="Previous">
          <ChevronLeft className="h-3.5 w-3.5" /> Previous
        </PageLink>
        <span
          className="inline-flex min-w-[4.5rem] items-center justify-center rounded-md border border-accent/40 bg-accent/10 px-2.5 py-1 text-xs font-semibold tabular-nums text-ink"
          aria-current="page"
        >
          {page} / {totalPages}
        </span>
        <PageLink href={href(page + 1)} disabled={page >= totalPages} label="Next">
          Next <ChevronRight className="h-3.5 w-3.5" />
        </PageLink>
        <PageLink href={href(totalPages)} disabled={page >= totalPages} label="Last">
          Last <ChevronsRight className="h-3.5 w-3.5" />
        </PageLink>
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
    return (
      <span className="inline-flex items-center gap-1 rounded-md border border-line px-3 py-1 text-xs text-muted" aria-disabled="true">
        {children}
      </span>
    );
  }
  return (
    <Link href={href} aria-label={label} className="inline-flex items-center gap-1 rounded-md border border-line bg-panel px-3 py-1 text-xs hover:bg-paper">
      {children}
    </Link>
  );
}