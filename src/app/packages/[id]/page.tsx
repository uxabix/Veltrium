import { notFound } from "next/navigation";
import { getDb } from "@/db/client";
import { PackageView } from "@/components/package-view";
import { backCrumb, mergeSearchHref, readPage, slicePage } from "@/lib/paging";
import { getPackageProfile, listPackageUsage } from "@/server/packages";

export const dynamic = "force-dynamic";

export default async function PackagePage({
  params,
  searchParams,
}: {
  params: { id: string };
  searchParams: Record<string, string | string[] | undefined>;
}) {
  const id = Number(params.id);
  if (!Number.isInteger(id)) notFound();
  const db = await getDb();
  const profile = await getPackageProfile(db, id);
  if (!profile || profile.kind !== "component") notFound();
  const usage = await listPackageUsage(db, profile.name, "component");
  const read = (key: string) => {
    const value = searchParams[key];
    return Array.isArray(value) ? value[0] : value;
  };
  const path = `/packages/${id}`;
  const partsPage = slicePage(usage.parts, readPage(searchParams.page));
  const emptyPager = { page: 1, totalPages: 1, total: 0, href: () => path };
  return (
    <PackageView
      kind="component"
      listHref={backCrumb("Packages", "/packages", searchParams.from).href}
      notice={read("notice")}
      error={read("error")}
      editing={Boolean(read("edit") || read("error"))}
      profile={profile}
      parts={partsPage.rows}
      partsPager={{
        page: partsPage.page,
        totalPages: partsPage.totalPages,
        total: partsPage.total,
        href: (target) => mergeSearchHref(path, searchParams, { page: target }),
      }}
      models={[]}
      modelsPager={emptyPager}
      cells={[]}
      cellsPager={emptyPager}
    />
  );
}
