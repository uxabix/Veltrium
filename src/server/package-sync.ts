import { existsSync } from "fs";
import path from "path";
import { and, eq } from "drizzle-orm";
import type { AppDatabase } from "@/db/client";
import {
  PACKAGE_PROFILE_MERGE,
  canonicalPackageName,
  normalizePackage,
  packageFromMpnBracket,
} from "@/lib/package-names";
import { attributeDefinitions, componentAttributeValues, components, packageImages, packageProfiles } from "@/db/schema";
import { getComponent, listCategories, saveComponentAttributes } from "@/server/catalog";
import { ensurePackageProfile } from "@/server/packages";
import { loadReferenceCsv, type ReferenceRow } from "../../scripts/enrich/parse-reference-csv";

function defaultReferenceCsvPath(): string | null {
  const candidates = [
    process.env.PACKAGE_REFERENCE_CSV?.trim(),
    path.join(process.cwd(), "reference", "ICs-catalog.csv"),
    "C:\\Users\\kiril\\Downloads\\ICs(Лист1) (4).csv",
  ].filter(Boolean) as string[];
  for (const candidate of candidates) {
    if (existsSync(candidate)) return candidate;
  }
  return null;
}

function coreMpn(mpn: string): string {
  return mpn.replace(/\s*\[.*?\]\s*/g, " ").trim().toLowerCase();
}

function resolvePackage(
  mpn: string,
  category: string | null,
  refsByCore: Map<string, ReferenceRow[]>,
  current: string | null,
): string | null {
  const bracket = packageFromMpnBracket(mpn);
  if (bracket) {
    const norm = normalizePackage(bracket, mpn, category, current);
    if (norm) return norm;
  }

  const lowerMpn = mpn.toLowerCase();
  if (lowerMpn.includes("[through-hole]") || lowerMpn.includes("through-hole")) {
    return normalizePackage("through hole diode", mpn, category, current);
  }

  const core = coreMpn(mpn);
  const candidates = refsByCore.get(core) ?? [];
  if (candidates.length === 1) {
    return normalizePackage(candidates[0]!.package, mpn, category, current);
  }
  if (candidates.length > 1 && bracket) {
    const bLower = bracket.trim().toLowerCase();
    for (const row of candidates) {
      const norm = normalizePackage(row.package, mpn, category, current);
      if (norm && (norm.toLowerCase() === bLower || row.package.toLowerCase().includes(bLower))) return norm;
    }
  }
  if (candidates.length > 1) {
    const byPkg = candidates.map((row) => normalizePackage(row.package, mpn, category, current)).filter(Boolean) as string[];
    const unique = [...new Set(byPkg)];
    if (unique.length === 1) return unique[0]!;
  }

  if (current?.trim()) return canonicalPackageName(normalizePackage(current, mpn, category, current) ?? current);

  return normalizePackage(mpn, mpn, category, current);
}

async function foldPackageAliasesOnComponents(db: AppDatabase, pkgDefId: number): Promise<number> {
  let updated = 0;
  const rows = await db
    .select({
      componentId: componentAttributeValues.componentId,
      valueText: componentAttributeValues.valueText,
    })
    .from(componentAttributeValues)
    .where(eq(componentAttributeValues.attributeDefinitionId, pkgDefId));
  for (const row of rows) {
    const stored = row.valueText?.trim() ?? "";
    if (!stored) continue;
    const canon = canonicalPackageName(stored);
    if (canon.toLowerCase() === stored.toLowerCase()) continue;
    const full = await getComponent(db, row.componentId);
    if (!full) continue;
    await saveComponentAttributes(db, row.componentId, full.version, [{ definitionId: pkgDefId, value: canon }]);
    updated++;
  }
  return updated;
}

export async function mergeDuplicatePackageProfiles(db: AppDatabase): Promise<number> {
  let merged = 0;
  for (const [from, to] of PACKAGE_PROFILE_MERGE) {
    const [fromProf] = await db
      .select()
      .from(packageProfiles)
      .where(and(eq(packageProfiles.kind, "component"), eq(packageProfiles.name, from)));
    const [toProf] = await db
      .select()
      .from(packageProfiles)
      .where(and(eq(packageProfiles.kind, "component"), eq(packageProfiles.name, to)));
    if (!fromProf) continue;
    const targetId = toProf?.id ?? (await ensurePackageProfile(db, to, "component"))?.id;
    if (!targetId) continue;
    await db.update(packageImages).set({ packageProfileId: targetId }).where(eq(packageImages.packageProfileId, fromProf.id));
    await db.delete(packageProfiles).where(eq(packageProfiles.id, fromProf.id));
    merged++;
  }
  return merged;
}

export async function syncPackagesFromReference(
  db: AppDatabase,
  csvPath?: string | null,
): Promise<{ updated: number; profiles: number; mergedProfiles: number }> {
  const [pkgDef] = await db.select().from(attributeDefinitions).where(eq(attributeDefinitions.code, "package"));
  if (!pkgDef) throw new Error("package attribute definition missing");

  const resolvedPath = csvPath ?? defaultReferenceCsvPath();
  const refsByCore = new Map<string, ReferenceRow[]>();
  if (resolvedPath) {
    for (const row of loadReferenceCsv(resolvedPath)) {
      const key = row.icName.trim().toLowerCase();
      const list = refsByCore.get(key) ?? [];
      list.push(row);
      refsByCore.set(key, list);
    }
  }

  const categories = await listCategories(db);
  const catName = new Map(categories.map((c) => [c.id, c.name]));
  const rows = await db.select().from(components);
  let updated = 0;
  const packageNames = new Set<string>();

  for (const row of rows) {
    const [attr] = await db
      .select()
      .from(componentAttributeValues)
      .where(and(eq(componentAttributeValues.componentId, row.id), eq(componentAttributeValues.attributeDefinitionId, pkgDef.id)));
    const currentRaw = attr?.valueText?.trim() || null;
    const current = currentRaw ? canonicalPackageName(currentRaw) : null;
    const category = row.categoryId ? catName.get(row.categoryId) ?? null : null;
    const mpn = row.manufacturerPartNumber?.trim() || row.name;
    const resolved = resolvePackage(mpn, category, refsByCore, current);
    const finalName = resolved ? canonicalPackageName(resolved) : current;
    if (!finalName) continue;

    packageNames.add(finalName);
    const normCurrent = (current ?? "").toLowerCase();
    const normFinal = finalName.toLowerCase();
    if (normCurrent === normFinal) continue;

    const full = await getComponent(db, row.id);
    if (!full) continue;
    await saveComponentAttributes(db, row.id, full.version, [{ definitionId: pkgDef.id, value: finalName }]);
    updated++;
  }

  for (const name of packageNames) {
    await ensurePackageProfile(db, name, "component");
  }

  const allAttrs = await db
    .select({ valueText: componentAttributeValues.valueText })
    .from(componentAttributeValues)
    .where(eq(componentAttributeValues.attributeDefinitionId, pkgDef.id));
  for (const row of allAttrs) {
    const name = row.valueText?.trim();
    if (!name) continue;
    await ensurePackageProfile(db, canonicalPackageName(name), "component");
  }

  const folded = await foldPackageAliasesOnComponents(db, pkgDef.id);
  updated += folded;

  const mergedProfiles = await mergeDuplicatePackageProfiles(db);
  const { markLabWrite } = await import("@/server/lab-write");
  markLabWrite(db);
  return { updated, profiles: packageNames.size, mergedProfiles };
}