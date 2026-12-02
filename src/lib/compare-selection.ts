export type ComparePick = { id: string; label: string; kind?: string };

const PREFIX = "veltrium-compare:";

function key(scope: string) {
  return PREFIX + scope;
}

export function loadComparePicks(scope: string): ComparePick[] {
  try {
    const raw = sessionStorage.getItem(key(scope));
    if (!raw) return [];
    const parsed = JSON.parse(raw) as ComparePick[];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item) => item && typeof item.id === "string" && typeof item.label === "string");
  } catch {
    return [];
  }
}

export function saveComparePicks(scope: string, picks: ComparePick[]) {
  try {
    if (picks.length === 0) sessionStorage.removeItem(key(scope));
    else sessionStorage.setItem(key(scope), JSON.stringify(picks));
  } catch {
    /* ignore */
  }
}

export function mixedCompareKinds(picks: ComparePick[], multiKind: boolean) {
  if (!multiKind) return false;
  const kinds = new Set(picks.map((p) => p.kind).filter(Boolean));
  return kinds.size > 1;
}