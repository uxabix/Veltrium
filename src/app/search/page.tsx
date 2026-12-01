import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { Thumb } from "@/components/thumb";
import { EmptyState, PageHeader } from "@/components/ui";
import { getDb } from "@/db/client";
import { matchAppCommands } from "@/components/app-commands";
import { Pager } from "@/components/ui";
import { readPage, slicePage, withFrom } from "@/lib/paging";
import { searchLab, type SearchHit } from "@/server/search";

export const dynamic = "force-dynamic";

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Record<string, string | string[] | undefined>;
}) {
  const raw = searchParams.q;
  const query = (Array.isArray(raw) ? raw[0] : raw ?? "").trim();
  const result = query ? await searchLab(await getDb(), query, 200) : { hits: [], interpretation: "" };
  const combined = query ? [...matchAppCommands(query), ...result.hits] : [];
  const paged = slicePage(combined, readPage(searchParams.page));
  const groups: { kind: string; hits: SearchHit[] }[] = [];
  for (const hit of paged.rows) {
    const group = groups.find((item) => item.kind === hit.kind);
    if (group) group.hits.push(hit);
    else groups.push({ kind: hit.kind, hits: [hit] });
  }

  return (
    <div className="grid gap-5">
      <PageHeader
        title="Search"
        lede={result.interpretation || (query ? `Matches for “${query}”.` : "Type a part, package, or a requirement such as NPN 100V 10A.")}
        crumbs={[{ href: "/", label: "Laboratory" }, { label: "Search" }]}
      />
      {!query ? <EmptyState>Enter a name, part number, package, or cell code in the search field.</EmptyState> : null}
      {query && groups.length === 0 ? <EmptyState>No matches.</EmptyState> : null}
      <Pager page={paged.page} totalPages={paged.totalPages} href={(target) => {
        const params = new URLSearchParams();
        if (query) params.set("q", query);
        if (target > 1) params.set("page", String(target));
        return `/search?${params.toString()}`;
      }} />
      {groups.map((group) => (
        <section key={group.kind}>
          <h2 className="mb-2 text-sm font-semibold">{group.kind}</h2>
          <ul className="divide-y divide-line overflow-hidden rounded-lg border border-line bg-panel">
            {group.hits.map((hit) => (
              <li key={`${hit.href}-${hit.title}`}>
                <Link href={withFrom(hit.href, `/search?${new URLSearchParams({ q: query, ...(paged.page > 1 ? { page: String(paged.page) } : {}) }).toString()}`)} className="flex items-center gap-3 px-3 py-2 hover:bg-paper">
                  <Thumb src={hit.image} alt="" />
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium">{hit.title}</span>
                    {hit.detail ? <span className="block text-xs text-muted">{hit.detail}</span> : null}
                  </span>
                  <ChevronRight className="h-4 w-4 text-muted" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
