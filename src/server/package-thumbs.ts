import { and, eq, inArray } from "drizzle-orm";
import type { AppDatabase } from "@/db/client";
import { attributeDefinitions, componentAttributeValues } from "@/db/schema";
import { listPackageProfiles } from "@/server/package-profiles-read";
import { lookupPackageThumb, packageThumbByName } from "@/server/package-thumb-utils";

export async function componentPackageThumbs(db: AppDatabase, componentIds: number[]) {
  const thumbs = new Map<number, string>();
  const ids = [...new Set(componentIds.filter((id) => Number.isInteger(id)))];
  if (ids.length === 0) return thumbs;
  const [profiles, assigned] = await Promise.all([
    listPackageProfiles(db, "component"),
    db
      .select({
        componentId: componentAttributeValues.componentId,
        valueText: componentAttributeValues.valueText,
      })
      .from(componentAttributeValues)
      .innerJoin(attributeDefinitions, eq(attributeDefinitions.id, componentAttributeValues.attributeDefinitionId))
      .where(and(inArray(componentAttributeValues.componentId, ids), eq(attributeDefinitions.code, "package"))),
  ]);
  const byName = packageThumbByName(profiles);
  for (const row of assigned) {
    const url = lookupPackageThumb(byName, row.valueText);
    if (url) thumbs.set(row.componentId, url);
  }
  return thumbs;
}