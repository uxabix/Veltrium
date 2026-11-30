"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { searchLabAction } from "@/app/search/actions";
import type { SearchHit } from "@/server/search";

export function GlobalSearch() {
  const router = useRouter();
  const pathname = usePathname();
  const box = useRef<HTMLDivElement>(null);
  const request = useRef(0);
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<SearchHit[]>([]);
  const [interpretation, setInterpretation] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setHits([]);
      setInterpretation("");
      setOpen(false);
      setPending(false);
      return;
    }
    const id = ++request.current;
    const timer = window.setTimeout(() => {
      setPending(true);
      void searchLabAction(trimmed).then((next) => {
        if (id !== request.current) return;
        setHits(next.hits);
        setInterpretation(next.interpretation);
        setActive(0);
        setOpen(true);
        setPending(false);
      });
    }, 160);
    return () => window.clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    function close(event: MouseEvent) {
      if (!box.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const allHref = `/search?q=${encodeURIComponent(query.trim())}`;
  const choices = hits.length > 0 ? [...hits.map((hit) => hit.href), allHref] : [];

  function go(href: string) {
    setOpen(false);
    router.push(href);
  }

  return (
    <div ref={box} className="relative px-3 pb-1 pt-3">
      <form
        action="/search"
        method="get"
        onSubmit={(event) => {
          const href = choices[active];
          if (!href) return;
          event.preventDefault();
          go(href);
        }}
      >
        <input
          name="q"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onFocus={() => {
            if (query.trim()) setOpen(true);
          }}
          onKeyDown={(event) => {
            if (!open || choices.length === 0) return;
            if (event.key === "ArrowDown") {
              event.preventDefault();
              setActive((index) => Math.min(index + 1, choices.length - 1));
            } else if (event.key === "ArrowUp") {
              event.preventDefault();
              setActive((index) => Math.max(index - 1, 0));
            } else if (event.key === "Escape") {
              setOpen(false);
            }
          }}
          placeholder="NPN 100V 10A, 10k resistor…"
          aria-label="Search the lab"
          autoComplete="off"
          className="w-full border border-line bg-white px-2 py-1.5 text-sm text-ink"
        />
      </form>
      {open ? (
        <ul className="absolute left-3 z-30 mt-1 max-h-[70vh] w-[min(26rem,calc(100vw-1.5rem))] overflow-auto border border-line bg-white shadow-lg">
          {interpretation ? <li className="px-3 py-2 text-xs text-muted">{interpretation}</li> : null}
          {hits.length === 0 ? (
            <li className="px-3 py-2 text-sm text-muted">{pending ? "Searching…" : "No matches"}</li>
          ) : (
            hits.map((hit, index) => (
              <li key={`${hit.kind}-${hit.href}-${hit.title}`}>
                <Link
                  href={hit.href}
                  onMouseEnter={() => setActive(index)}
                  className={`grid grid-cols-[7.5rem_1fr] gap-2 px-3 py-2 text-sm ${index === active ? "bg-paper" : ""}`}
                >
                  <span className="text-xs uppercase tracking-wide text-muted">{hit.kind}</span>
                  <span className="flex min-w-0 items-center gap-2">
                    {hit.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={hit.image} alt="" className="h-8 w-8 shrink-0 border border-line bg-white object-contain" />
                    ) : null}
                    <span className="min-w-0">
                      <span className="block truncate font-medium">{hit.title}</span>
                      {hit.detail ? <span className="block truncate text-xs text-muted">{hit.detail}</span> : null}
                    </span>
                  </span>
                </Link>
              </li>
            ))
          )}
          {query.trim() ? (
            <li>
              <Link
                href={allHref}
                onMouseEnter={() => setActive(hits.length)}
                className={`block px-3 py-2 text-sm text-accent underline ${active === hits.length && hits.length > 0 ? "bg-paper" : ""}`}
              >
                Show all results
              </Link>
            </li>
          ) : null}
        </ul>
      ) : null}
    </div>
  );
}
