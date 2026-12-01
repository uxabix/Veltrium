import { notFound } from "next/navigation";
import { getDb } from "@/db/client";
import { PackageView } from "@/components/package-view";
import { backCrumb, mergeSearchHref, readNamedPage, slicePage } from "@/lib/paging";
import { getPackageProfile, listPackageUsage } from "@/server/packages";

export const dynamic = "force-dynamic";

export default async function BatteryPackagePage({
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
  if (!profile || profile.kind !== "battery") notFound();
  const usage = await listPackageUsage(db, profile.name, "battery");
  const read = (key: string) => {
    const value = searchParams[key];
    return Array.isArray(value) ? value[0] : value;
  };
  const path = `/battery-packages/${id}`;
  const modelsPage = slicePage(usage.models, readNamedPage(searchParams, "modelsPage"));
  const cellsPage = slicePage(usage.cells, readNamedPage(searchParams, "cellsPage"));
  const emptyPager = { page: 1, totalPages: 1, total: 0, href: () => path };
  return (
    <PackageView
      kind="battery"
      listHref={backCrumb("Cell formats", "/battery-packages", searchParams.from).href}
      notice={read("notice")}
      error={read("error")}
      editing={Boolean(read("edit") || read("error"))}
      profile={profile}
      parts={[]}
      partsPager={emptyPager}
      models={modelsPage.rows}
      modelsPager={{
        page: modelsPage.page,
        totalPages: modelsPage.totalPages,
        total: modelsPage.total,
        param: "modelsPage",
        href: (target) => mergeSearchHref(path, searchParams, { modelsPage: target }, ["modelsPage"]),
      }}
      cells={cellsPage.rows}
      cellsPager={{
        page: cellsPage.page,
        totalPages: cellsPage.totalPages,
        total: cellsPage.total,
        param: "cellsPage",
        href: (target) => mergeSearchHref(path, searchParams, { cellsPage: target }, ["cellsPage"]),
      }}
    />
  );
}
