import { notFound } from "next/navigation";
import { getDb } from "@/db/client";
import { PackageView } from "@/components/package-view";
import { backCrumb } from "@/lib/paging";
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
  return (
    <PackageView
      kind="battery"
      listHref={backCrumb("Cell formats", "/battery-packages", searchParams.from).href}
      notice={read("notice")}
      error={read("error")}
      editing={Boolean(read("edit") || read("error"))}
      profile={profile}
      parts={usage.parts}
      models={usage.models}
      cells={usage.cells}
    />
  );
}
