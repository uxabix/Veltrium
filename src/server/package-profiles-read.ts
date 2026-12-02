import { asc, eq } from "drizzle-orm";
import type { AppDatabase } from "@/db/client";
import { packageImages, packageProfiles } from "@/db/schema";

export type PackageKind = "component" | "battery";

export async function listPackageProfiles(db: AppDatabase, kind?: PackageKind) {
  const profiles = await db
    .select()
    .from(packageProfiles)
    .where(kind ? eq(packageProfiles.kind, kind) : undefined)
    .orderBy(asc(packageProfiles.name));
  if (profiles.length === 0) return [];
  const images = await db.select().from(packageImages).orderBy(asc(packageImages.id));
  return profiles.map((profile) => ({
    ...profile,
    images: images.filter((image) => image.packageProfileId === profile.id),
  }));
}