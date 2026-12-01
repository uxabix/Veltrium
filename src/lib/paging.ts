export const pageSize = 25;

/** Package cards use 2 columns from `sm` and 3 from `xl`, so the page length must divide both. */
export const cardPageSize = 24;

export function safeReturnPath(value: string | undefined, fallback: string) {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.includes("\\") || value.includes("://")) return fallback;
  return value;
}

export function withFrom(href: string, from: string) {
  const hashAt = href.indexOf("#");
  const hash = hashAt >= 0 ? href.slice(hashAt) : "";
  const bare = hashAt >= 0 ? href.slice(0, hashAt) : href;
  const queryAt = bare.indexOf("?");
  const path = queryAt >= 0 ? bare.slice(0, queryAt) : bare;
  const params = new URLSearchParams(queryAt >= 0 ? bare.slice(queryAt + 1) : "");
  params.set("from", from);
  return `${path}?${params.toString()}${hash}`;
}

export function backCrumb(label: string, fallback: string, from: string | string[] | undefined) {
  const raw = Array.isArray(from) ? from[0] : from;
  const href = safeReturnPath(raw, fallback);
  const path = href.split("?")[0];
  const sameList = path === fallback;
  return { href, label: sameList ? label : "Back" };
}

export function readPage(value: string | string[] | undefined) {
  const raw = Array.isArray(value) ? value[0] : value;
  const page = Number(raw);
  return Number.isInteger(page) && page > 0 ? page : 1;
}

export function readNamedPage(
  searchParams: Record<string, string | string[] | undefined>,
  key = "page",
) {
  const value = searchParams[key];
  return readPage(value);
}

/** Build a detail-page URL, keeping unrelated query keys and applying page patches. */
export function mergeSearchHref(
  path: string,
  searchParams: Record<string, string | string[] | undefined>,
  patch: Record<string, string | number | undefined>,
  omit: string[] = [],
) {
  const params = new URLSearchParams();
  const reserved = new Set([...omit, ...Object.keys(patch)]);
  for (const [key, value] of Object.entries(searchParams)) {
    if (reserved.has(key)) continue;
    const raw = Array.isArray(value) ? value[0] : value;
    if (raw) params.set(key, raw);
  }
  for (const [key, value] of Object.entries(patch)) {
    if (value === undefined || value === "") continue;
    const isPageKey = key === "page" || key.endsWith("Page");
    if (isPageKey && Number(value) <= 1) continue;
    params.set(key, String(value));
  }
  const qs = params.toString();
  return `${path}${qs ? `?${qs}` : ""}`;
}

export function slicePage<T>(rows: T[], requestedPage: number, size = pageSize) {
  const totalPages = Math.max(1, Math.ceil(rows.length / size));
  const page = Math.min(requestedPage, totalPages);
  const start = (page - 1) * size;
  return { rows: rows.slice(start, start + size), page, totalPages, total: rows.length };
}
