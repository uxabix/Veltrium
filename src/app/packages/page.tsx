import { getDb } from "@/db/client";
import { PackageLibrary } from "@/components/package-library";
import { cardPageSize, readPage, slicePage } from "@/lib/paging";
import { listPackageProfiles } from "@/server/packages";

export const dynamic = "force-dynamic";

export default async function PackagesPage({
  searchParams,
}: {
  searchParams: Record<string, string | string[] | undefined>;
}) {
  const read = (key: string) => {
    const value = searchParams[key];
    return Array.isArray(value) ? value[0] : value;
  };
  const queryText = read("q") ?? "";
  const query = queryText.trim().toLowerCase();
  const returnTo = queryText ? `/packages?q=${encodeURIComponent(queryText)}` : "/packages";
  const profiles = (await listPackageProfiles(await getDb(), "component")).filter((profile) => {
    if (!query) return true;
    return [profile.name, profile.dimensions, profile.notes].join(" ").toLowerCase().includes(query);
  });
  const paged = slicePage(profiles, readPage(searchParams.page), cardPageSize);
  const pageHref = (target: number) => {
    const params = new URLSearchParams();
    if (queryText) params.set("q", queryText);
    if (target > 1) params.set("page", String(target));
    const text = params.toString();
    return `/packages${text ? `?${text}` : ""}`;
  };
  return (
    <PackageLibrary
      kind="component"
      title="Packages"
      lede="Component footprints. Open one to see its picture, size, and the parts that use it."
      returnTo={returnTo}
      query={queryText}
      notice={read("notice")}
      error={read("error")}
      profiles={paged.rows}
      page={paged.page}
      totalPages={paged.totalPages}
      pageHref={pageHref}
    />
  );
}
