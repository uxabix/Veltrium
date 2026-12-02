import { mergeSearchHref, readNamedPage } from "@/lib/paging";

export const MAX_RESULT_PANES = 4;

export function readPaneCount(searchParams: Record<string, string | string[] | undefined>): number {
  const raw = searchParams.panes;
  const text = Array.isArray(raw) ? raw[0] : raw;
  const n = Number(text);
  if (!Number.isFinite(n) || n < 1) return 1;
  return Math.min(MAX_RESULT_PANES, Math.floor(n));
}

export function panePageParam(paneIndex: number): string {
  return paneIndex === 0 ? "page" : `page${paneIndex + 1}`;
}

export function readPanePage(
  searchParams: Record<string, string | string[] | undefined>,
  paneIndex: number,
): number {
  return readNamedPage(searchParams, panePageParam(paneIndex));
}

export function panePageHref(
  path: string,
  searchParams: Record<string, string | string[] | undefined>,
  paneIndex: number,
  targetPage: number,
) {
  return mergeSearchHref(path, searchParams, { [panePageParam(paneIndex)]: targetPage });
}

export function addPaneHref(
  path: string,
  searchParams: Record<string, string | string[] | undefined>,
  paneCount: number,
) {
  if (paneCount >= MAX_RESULT_PANES) return null;
  return mergeSearchHref(path, searchParams, { panes: paneCount + 1 });
}

export function collapsePanesHref(
  path: string,
  searchParams: Record<string, string | string[] | undefined>,
) {
  return mergeSearchHref(
    path,
    searchParams,
    { panes: 1, page2: undefined, page3: undefined, page4: undefined },
    ["page2", "page3", "page4"],
  );
}

/** Remove pane `paneIndex` (0-based); re-map remaining page keys. */
export function closePaneHref(
  path: string,
  searchParams: Record<string, string | string[] | undefined>,
  paneIndex: number,
  paneCount: number,
) {
  if (paneCount <= 1) return collapsePanesHref(path, searchParams);
  const patch: Record<string, string | number | undefined> = { panes: paneCount - 1 };
  for (let newIndex = 0; newIndex < paneCount - 1; newIndex++) {
    const oldIndex = newIndex < paneIndex ? newIndex : newIndex + 1;
    const pageVal = readPanePage(searchParams, oldIndex);
    const key = panePageParam(newIndex);
    patch[key] = pageVal > 1 ? pageVal : undefined;
  }
  patch[panePageParam(paneCount - 1)] = undefined;
  return mergeSearchHref(path, searchParams, patch);
}

export function paneControlLinks(
  path: string,
  searchParams: Record<string, string | string[] | undefined>,
  paneCount: number,
) {
  return {
    addHref: addPaneHref(path, searchParams, paneCount),
    collapseHref: paneCount > 1 ? collapsePanesHref(path, searchParams) : null,
    closeHrefs: Array.from({ length: paneCount }, (_, index) =>
      paneCount > 1 ? closePaneHref(path, searchParams, index, paneCount) : null,
    ),
  };
}