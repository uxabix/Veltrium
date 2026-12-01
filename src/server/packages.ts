import { and, asc, eq, inArray, sql } from "drizzle-orm";
import type { AppDatabase } from "@/db/client";
import {
  attributeDefinitions,
  batteries,
  batteryModels,
  componentAttributeValues,
  componentCategories,
  components,
  packageImages,
  packageProfiles,
} from "@/db/schema";
import { withFrom } from "@/lib/paging";
import { markLabWrite } from "@/server/lab-write";
import { AppError } from "./errors";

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

export async function ensurePackageProfile(db: AppDatabase, name: string, kind: PackageKind) {
  const trimmed = name.trim();
  if (!trimmed) return null;
  const [existing] = await db
    .select()
    .from(packageProfiles)
    .where(and(eq(packageProfiles.kind, kind), eq(packageProfiles.name, trimmed)));
  if (existing) return existing;
  const created = await db.insert(packageProfiles).values({ name: trimmed, kind }).returning();
  return created[0] ?? null;
}

export function packageHintsFromForm(formData: FormData) {
  return {
    dimensions: String(formData.get("packageDimensions") || ""),
    notes: String(formData.get("packageNotes") || ""),
    imageUrl: String(formData.get("packageImageUrl") || ""),
    imageCaption: String(formData.get("packageImageCaption") || ""),
  };
}

export async function rememberComponentPackage(db: AppDatabase, componentId: number, formData: FormData) {
  const [row] = await db
    .select({ valueText: componentAttributeValues.valueText })
    .from(componentAttributeValues)
    .innerJoin(attributeDefinitions, eq(attributeDefinitions.id, componentAttributeValues.attributeDefinitionId))
    .where(and(eq(componentAttributeValues.componentId, componentId), eq(attributeDefinitions.code, "package")));
  if (!row?.valueText) return;
  await savePackageHints(db, row.valueText, "component", packageHintsFromForm(formData));
}

export async function savePackageProfile(
  db: AppDatabase,
  input: {
    id: number | null;
    kind: PackageKind;
    name: string;
    dimensions: string;
    notes: string;
    imageUrl: string;
    imageCaption: string;
  },
) {
  const name = input.name.trim();
  if (!name) throw new AppError("Enter a package name.");
  const dimensions = input.dimensions.trim();
  const notes = input.notes.trim();
  const imageUrl = input.imageUrl.trim();
  let profileId = input.id;

  if (profileId) {
    const [current] = await db.select().from(packageProfiles).where(eq(packageProfiles.id, profileId));
    if (!current || current.kind !== input.kind) throw new AppError("That package was not found.");
    const [clash] = await db
      .select()
      .from(packageProfiles)
      .where(and(eq(packageProfiles.kind, input.kind), eq(packageProfiles.name, name)));
    if (clash && clash.id !== profileId) throw new AppError("A package with this name already exists.");
    await db
      .update(packageProfiles)
      .set({ name, dimensions, notes, updatedAt: new Date() })
      .where(eq(packageProfiles.id, profileId));
  } else {
    const [clash] = await db
      .select()
      .from(packageProfiles)
      .where(and(eq(packageProfiles.kind, input.kind), eq(packageProfiles.name, name)));
    if (clash) throw new AppError("A package with this name already exists. Edit it in the list.");
    const created = await db.insert(packageProfiles).values({ name, kind: input.kind, dimensions, notes }).returning();
    profileId = created[0]?.id ?? null;
  }

  if (!profileId) throw new AppError("The package could not be saved.");
  if (imageUrl) {
    if (!/^https?:\/\//i.test(imageUrl)) throw new AppError("Package image URLs must start with http:// or https://.");
    await db.insert(packageImages).values({
      packageProfileId: profileId,
      url: imageUrl,
      caption: input.imageCaption.trim(),
    });
  }
  markLabWrite(db);
}

export async function deletePackageProfile(db: AppDatabase, id: number, kind: PackageKind) {
  const [current] = await db.select().from(packageProfiles).where(eq(packageProfiles.id, id));
  if (!current || current.kind !== kind) throw new AppError("That package was not found.");
  await db.transaction(async (tx) => {
    await tx.delete(packageImages).where(eq(packageImages.packageProfileId, id));
    await tx.delete(packageProfiles).where(eq(packageProfiles.id, id));
  });
  markLabWrite(db);
}

export async function removePackageImage(db: AppDatabase, imageId: number, kind: PackageKind) {
  const [image] = await db.select().from(packageImages).where(eq(packageImages.id, imageId));
  if (!image) throw new AppError("That image no longer exists.");
  const [profile] = await db.select().from(packageProfiles).where(eq(packageProfiles.id, image.packageProfileId));
  if (!profile || profile.kind !== kind) throw new AppError("That image does not belong to this list.");
  await db.delete(packageImages).where(eq(packageImages.id, imageId));
  markLabWrite(db);
}

export async function savePackageHints(
  db: AppDatabase,
  name: string,
  kind: PackageKind,
  hints: { dimensions?: string; notes?: string; imageUrl?: string; imageCaption?: string },
) {
  const dimensions = hints.dimensions?.trim() ?? "";
  const notes = hints.notes?.trim() ?? "";
  const imageUrl = hints.imageUrl?.trim() ?? "";
  if (!name.trim() || (!dimensions && !notes && !imageUrl)) return;
  const profile = await ensurePackageProfile(db, name, kind);
  if (!profile) return;
  if (dimensions || notes) {
    await db
      .update(packageProfiles)
      .set({
        dimensions: dimensions || profile.dimensions,
        notes: notes || profile.notes,
        updatedAt: new Date(),
      })
      .where(eq(packageProfiles.id, profile.id));
  }
  if (imageUrl) {
    if (!/^https?:\/\//i.test(imageUrl)) throw new AppError("Package image URLs must start with http:// or https://.");
    await db.insert(packageImages).values({
      packageProfileId: profile.id,
      url: imageUrl,
      caption: hints.imageCaption?.trim() ?? "",
    });
  }
  markLabWrite(db);
}

export async function getPackageProfile(db: AppDatabase, id: number) {
  const [profile] = await db.select().from(packageProfiles).where(eq(packageProfiles.id, id));
  if (!profile) return null;
  const images = await db.select().from(packageImages).where(eq(packageImages.packageProfileId, id)).orderBy(asc(packageImages.id));
  return { ...profile, images };
}

export function packageThumbByName(profiles: { name: string; images: { url: string }[] }[]) {
  const thumbs = new Map<string, string>();
  for (const profile of profiles) {
    const url = profile.images[0]?.url;
    if (url) thumbs.set(profile.name.trim().toLowerCase(), url);
  }
  return thumbs;
}

export function lookupPackageThumb(thumbs: Map<string, string>, name: string | null | undefined) {
  const key = name?.trim().toLowerCase();
  if (!key) return null;
  return thumbs.get(key) ?? null;
}

export type PackageProfileCard = {
  id: number;
  name: string;
  dimensions: string;
  notes: string;
  images: { url: string; caption: string }[];
};

export function findPackageProfileByName(profiles: PackageProfileCard[], name: string | null | undefined) {
  const key = name?.trim().toLowerCase();
  if (!key) return null;
  return profiles.find((profile) => profile.name.trim().toLowerCase() === key) ?? null;
}

export type PackageRefData = {
  name: string;
  href: string;
  dimensions: string;
  notes: string;
  imageUrl: string | null;
  imageCaption: string;
  kind: PackageKind;
};

export function packageRefData(profile: PackageProfileCard, kind: PackageKind, from?: string): PackageRefData {
  const base = kind === "battery" ? `/battery-packages/${profile.id}` : `/packages/${profile.id}`;
  const image = profile.images[0];
  return {
    name: profile.name,
    href: from ? withFrom(base, from) : base,
    dimensions: profile.dimensions,
    notes: profile.notes,
    imageUrl: image?.url ?? null,
    imageCaption: image?.caption ?? "",
    kind,
  };
}

/** First package-library image for each component whose package attribute matches a named footprint. */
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

export async function listPackageUsage(db: AppDatabase, name: string, kind: PackageKind) {
  const sameName = sql`lower(${name})`;
  if (kind === "battery") {
    const models = await db
      .select({
        id: batteryModels.id,
        manufacturer: batteryModels.manufacturer,
        model: batteryModels.model,
        chemistry: batteryModels.chemistry,
        nominalVoltageV: batteryModels.nominalVoltageV,
        nominalCapacityMah: batteryModels.nominalCapacityMah,
      })
      .from(batteryModels)
      .where(sql`lower(${batteryModels.formFactor}) = ${sameName}`)
      .orderBy(asc(batteryModels.manufacturer), asc(batteryModels.model));
    const cells = await db
      .select({
        id: batteries.id,
        code: batteries.code,
        model: batteryModels.model,
      })
      .from(batteries)
      .innerJoin(batteryModels, eq(batteryModels.id, batteries.batteryModelId))
      .where(sql`lower(${batteryModels.formFactor}) = ${sameName}`)
      .orderBy(asc(batteries.code));
    return { parts: [], models, cells };
  }
  const parts = await db
    .select({
      id: components.id,
      name: components.name,
      manufacturer: components.manufacturer,
      manufacturerPartNumber: components.manufacturerPartNumber,
      category: componentCategories.name,
    })
    .from(components)
    .innerJoin(componentAttributeValues, eq(componentAttributeValues.componentId, components.id))
    .innerJoin(attributeDefinitions, eq(attributeDefinitions.id, componentAttributeValues.attributeDefinitionId))
    .leftJoin(componentCategories, eq(componentCategories.id, components.categoryId))
    .where(and(eq(attributeDefinitions.code, "package"), sql`lower(${componentAttributeValues.valueText}) = ${sameName}`))
    .orderBy(asc(components.name));
  return { parts, models: [], cells: [] };
}
