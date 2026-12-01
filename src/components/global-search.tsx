"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Search, X } from "lucide-react";
import { searchLabAction } from "@/app/search/actions";
import { matchAppCommands } from "@/components/app-commands";
import type { SearchHit } from "@/server/search";
import { controlClass } from "@/components/styles";

export function GlobalSearch() {
  const router = useRouter();
  const pathname = usePathname();
  const box = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const request = useRef(0);
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<SearchHit[]>([]);
  const [interpretation, setInterpretation] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey) return;
      const tag = (event.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      event.preventDefault();
      input.current?.focus();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setHits([]);
      setInterpretation("");
      setOpen(false);
      setPending(false);
      return;
    }
    setOpen(true);
    setActive(0);
    const id = ++request.current;
    const timer = window.setTimeout(() => {
      setPending(true);
      void searchLabAction(trimmed)
        .then((next) => {
          if (id !== request.current) return;
          setHits(next.hits);
          setInterpretation(next.interpretation);
          setPending(false);
        })
        .catch(() => {
          if (id !== request.current) return;
          setHits([]);
          setInterpretation("");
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

  const pages = matchAppCommands(query);
  const shown: SearchHit[] = [...pages, ...hits];
  const allHref = `/search?q=${encodeURIComponent(query.trim())}`;
  const choices = shown.length > 0 ? [...shown.map((hit) => hit.href), allHref] : [];

  function go(href: string) {
    setOpen(false);
    router.push(href);
  }

  return (
    <div ref={box} className="relative min-w-0 flex-1">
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
        <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
        <input
          ref={input}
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
          className={`${controlClass} pl-8 pr-10`}
        />
        {query ? (
          <button type="button" aria-label="Clear search" className="absolute right-2 top-1/2 -translate-y-1/2 text-muted" onClick={() => setQuery("")}>
            <X className="h-4 w-4" />
          </button>
        ) : (
          <kbd className="pointer-events-none absolute right-2 top-1/2 hidden -translate-y-1/2 rounded border border-line px-1 text-[10px] text-muted sm:inline">/</kbd>
        )}
      </form>
      {open ? (
        <ul className="absolute left-0 z-30 mt-1 max-h-[70vh] w-full min-w-[18rem] overflow-auto rounded-md border border-line bg-panel">
          {interpretation ? <li className="px-3 py-2 text-xs text-muted">{interpretation}</li> : null}
          {shown.length === 0 ? (
            <li className="px-3 py-2 text-sm text-muted">{pending ? "Searching…" : "No matches"}</li>
          ) : (
            shown.map((hit, index) => (
              <li key={`${hit.kind}-${hit.href}-${hit.title}`}>
                <Link
                  href={hit.href}
                  onMouseEnter={() => setActive(index)}
                  className={`flex items-center gap-3 px-3 py-2 text-sm ${index === active ? "bg-paper" : ""}`}
                >
                  <span className="w-24 shrink-0 text-xs text-muted">{hit.kind}</span>
                  <span className="min-w-0">
                    <span className="block truncate font-medium">{hit.title}</span>
                    {hit.detail ? <span className="block truncate text-xs text-muted">{hit.detail}</span> : null}
                  </span>
                </Link>
              </li>
            ))
          )}
          {query.trim() ? (
            <li>
              <Link
                href={allHref}
                onMouseEnter={() => setActive(shown.length)}
                className={`block px-3 py-2 text-sm text-accent ${active === shown.length && shown.length > 0 ? "bg-paper" : ""}`}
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
