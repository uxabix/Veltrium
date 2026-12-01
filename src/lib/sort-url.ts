export function buildSortHref(
  path: string,
  searchParams: Record<string, string | string[] | undefined>,
  sort: string,
) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(searchParams)) {
    if (key === "page") continue;
    const items = Array.isArray(value) ? value : value !== undefined ? [value] : [];
    for (const item of items) params.append(key, item);
  }
  params.set("sort", sort);
  const query = params.toString();
  return query ? `${path}?${query}` : path;
}

/** Flip between asc and desc; if current is something else, land on `desc` first when defaultDescFirst. */
export function sortToggle(current: string, asc: string, desc: string, defaultDescFirst = false) {
  if (current === asc) return desc;
  if (current === desc) return asc;
  return defaultDescFirst ? desc : asc;
}

export function sortAxis(current: string, asc: string, desc: string): { active: boolean; direction: "asc" | "desc" } {
  if (current !== asc && current !== desc) return { active: false, direction: "asc" };
  return { active: true, direction: current === desc ? "desc" : "asc" };
}