import Link from "next/link";
import { getDb } from "@/db/client";
import { EmptyState, PageHeader } from "@/components/ui";
import { searchLab, type SearchHit } from "@/server/search";

export const dynamic = "force-dynamic";

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Record<string, string | string[] | undefined>;
}) {
  const raw = searchParams.q;
  const query = (Array.isArray(raw) ? raw[0] : raw ?? "").trim();
  const result = query ? await searchLab(await getDb(), query, 15) : { hits: [], interpretation: "" };
  const hits = result.hits;
  const groups: { kind: string; hits: SearchHit[] }[] = [];
  for (const hit of hits) {
    const group = groups.find((item) => item.kind === hit.kind);
    if (group) group.hits.push(hit);
    else groups.push({ kind: hit.kind, hits: [hit] });
  }

  return (
    <div className="grid gap-5">
      <PageHeader title="Search" lede={result.interpretation || (query ? `Matches for “${query}”.` : "Type a part, package, or a requirement such as NPN 100V 10A.")} />
      {!query ? <EmptyState>Enter a name, part number, package, or cell code.</EmptyState> : null}
      {query && hits.length === 0 ? <EmptyState>No matches.</EmptyState> : null}
      {groups.map((group) => (
        <section key={group.kind}>
          <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-muted">{group.kind}</h2>
          <ul className="divide-y divide-line border border-line bg-panel">
            {group.hits.map((hit) => (
              <li key={`${hit.href}-${hit.title}`}>
                <Link href={hit.href} className="flex items-center gap-3 px-3 py-2 hover:bg-paper">
                  {hit.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={hit.image} alt="" className="h-10 w-10 border border-line bg-white object-contain" />
                  ) : null}
                  <span className="min-w-0">
                    <span className="block font-medium">{hit.title}</span>
                    {hit.detail ? <span className="block text-xs text-muted">{hit.detail}</span> : null}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
