import { getDb } from "@/db/client";
import { PackageLibrary } from "@/components/package-library";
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
  return (
    <PackageLibrary
      kind="component"
      title="Packages"
      lede="Component footprints. Edit the size, comment, and reference images, or add a package that is not in the list."
      returnTo={returnTo}
      query={queryText}
      notice={read("notice")}
      error={read("error")}
      editId={read("edit")}
      profiles={profiles}
    />
  );
}
