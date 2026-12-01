import { readFileSync, readdirSync } from "fs";
import path from "path";
import { and, eq, inArray, sql } from "drizzle-orm";
import type { AppDatabase } from "@/db/client";
import {
  attributeDefinitions,
  batteries,
  batteryTests,
  componentAttributeValues,
  components,
} from "@/db/schema";
import { getComponent, listCategories, saveComponentAttributes, updateComponent } from "@/server/catalog";
import { canonicalPackageName } from "@/lib/package-names";
import { ensurePackageProfile } from "@/server/packages";
import { syncPackagesFromReference } from "@/server/package-sync";

export function bilingualDescription(english: string, russian: string): string {
  const en = english.trim();
  const ru = russian.trim();
  if (!en) return ru;
  if (!ru) return en;
  if (en === ru) return en;
  return `${en}\n\n${ru}`;
}

function normalizeMpn(value: string): string {
  return value.trim().toLowerCase();
}

function loadIdToMpn(): Map<number, string> {
  const indexPath = path.join(process.cwd(), "catalog-index.json");
  const index = JSON.parse(readFileSync(indexPath, "utf8")) as { id: number; mpn: string }[];
  return new Map(index.map((row) => [row.id, normalizeMpn(row.mpn)]));
}

function loadCuratedMaps() {
  const dir = path.join(process.cwd(), "scripts", "curated");
  const idToMpn = loadIdToMpn();
  const enByMpn = new Map<string, string>();
  const ruByMpn = new Map<string, string>();
  const descByMpn = new Map<string, string>();
  const attrsByMpn = new Map<string, Record<string, string>>();

  try {
    const enRows = JSON.parse(readFileSync(path.join(dir, "description-en-by-id.json"), "utf8")) as { id: number; descriptionEn: string }[];
    for (const r of enRows) {
      const mpn = idToMpn.get(r.id);
      if (mpn) enByMpn.set(mpn, r.descriptionEn);
    }
  } catch {
  }
  try {
    const ruRows = JSON.parse(readFileSync(path.join(process.cwd(), "catalog-descriptions-ru.json"), "utf8")) as {
      id: number;
      descriptionRu: string;
    }[];
    for (const r of ruRows) {
      const mpn = idToMpn.get(r.id);
      if (mpn) ruByMpn.set(mpn, r.descriptionRu);
    }
  } catch {
  }
  for (const file of readdirSync(dir).filter((f) => f.endsWith("-updates.json"))) {
    const rows = JSON.parse(readFileSync(path.join(dir, file), "utf8")) as {
      id: number;
      description?: string;
      attributes?: Record<string, string>;
    }[];
    for (const row of rows) {
      const mpn = idToMpn.get(row.id);
      if (!mpn) continue;
      if (row.description) descByMpn.set(mpn, row.description);
      if (row.attributes) {
        const prev = attrsByMpn.get(mpn) ?? {};
        attrsByMpn.set(mpn, { ...prev, ...row.attributes });
      }
    }
  }
  return { enByMpn, ruByMpn, descByMpn, attrsByMpn };
}

/** Re-apply curated bilingual text and attributes (snapshot files are often older than the repo). */
export async function enrichCatalogFromCurated(db: AppDatabase): Promise<{ descriptions: number; attributes: number }> {
  const maps = loadCuratedMaps();
  const defs = await db.select().from(attributeDefinitions).where(eq(attributeDefinitions.subject, "component"));
  const defByCode = new Map(defs.map((d) => [d.code, d.id]));
  const [pkgDef] = await db.select().from(attributeDefinitions).where(eq(attributeDefinitions.code, "package"));

  const rows = await db.select().from(components);
  let descriptions = 0;
  let attributes = 0;

  for (const row of rows) {
    const mpn = normalizeMpn(row.manufacturerPartNumber || row.name);
    const ru = maps.descByMpn.get(mpn) ?? maps.ruByMpn.get(mpn) ?? "";
    const en = maps.enByMpn.get(mpn) ?? "";
    const merged = bilingualDescription(en, ru);
    const full = await getComponent(db, row.id);
    if (!full) continue;

    if (merged && merged !== row.description.trim()) {
      await updateComponent(db, row.id, {
        categoryId: row.categoryId != null ? String(row.categoryId) : "",
        manufacturer: row.manufacturer,
        manufacturerPartNumber: row.manufacturerPartNumber,
        name: row.name,
        description: merged,
        datasheetUrl: row.datasheetUrl ?? "",
        imageUrl: row.imageUrl ?? "",
        notes: row.notes,
        supplierName: row.supplierName,
        supplierUrl: row.supplierUrl ?? "",
        supplierPartNumber: row.supplierPartNumber,
        lifecycle: row.lifecycle as "active" | "archived",
        version: full.version,
      });
      descriptions++;
    }

    const patch = maps.attrsByMpn.get(mpn);
    if (patch && Object.keys(patch).length) {
      const entries = Object.entries(patch)
        .map(([code, value]) => {
          const definitionId = defByCode.get(code);
          if (!definitionId) return null;
          const text = code === "package" ? canonicalPackageName(String(value)) : String(value);
          return { definitionId, value: text };
        })
        .filter((e): e is { definitionId: number; value: string } => e !== null);
      if (entries.length) {
        const refreshed = await getComponent(db, row.id);
        if (refreshed) {
          await saveComponentAttributes(db, row.id, refreshed.version, entries);
          attributes++;
        }
      }
    }

    if (pkgDef) {
      const [attr] = await db
        .select()
        .from(componentAttributeValues)
        .where(and(eq(componentAttributeValues.componentId, row.id), eq(componentAttributeValues.attributeDefinitionId, pkgDef.id)));
      const name = attr?.valueText?.trim();
      if (name) await ensurePackageProfile(db, name, "component");
    }
  }

  return { descriptions, attributes };
}

function cellBaseCode(code: string): string {
  const m = /^LI-(\d+)-\d+$/i.exec(code.trim());
  return m ? `LI-${m[1]}` : code.trim();
}

/** Merge mistaken duplicate cells (LI-6-1, LI-6-2 → LI-6) and keep all tests. */
export async function mergeDuplicateBatteryCells(db: AppDatabase): Promise<{ removed: number; merged: number }> {
  const cells = await db.select().from(batteries);
  const groups = new Map<string, typeof cells>();
  for (const cell of cells) {
    if (!/^LI-\d+-\d+$/i.test(cell.code)) continue;
    const base = cellBaseCode(cell.code);
    const list = groups.get(base) ?? [];
    list.push(cell);
    groups.set(base, list);
  }

  let removed = 0;
  let merged = 0;

  for (const [base, list] of groups) {
    if (list.length <= 1) continue;
    list.sort((a, b) => a.code.localeCompare(b.code));
    const keep = list[0]!;
    const drop = list.slice(1);
    await db.update(batteries).set({ code: base }).where(eq(batteries.id, keep.id));
    for (const dup of drop) {
      await db.update(batteryTests).set({ batteryId: keep.id }).where(eq(batteryTests.batteryId, dup.id));
      await db.delete(batteries).where(eq(batteries.id, dup.id));
      removed++;
    }
    merged++;
  }

  return { removed, merged };
}

export async function runPostSnapshotEnrichment(db: AppDatabase): Promise<string[]> {
  const notes: string[] = [];
  try {
    const catalog = await enrichCatalogFromCurated(db);
    notes.push(`Curated catalog: ${catalog.descriptions} descriptions, ${catalog.attributes} attribute rows updated.`);
  } catch (error) {
    notes.push(`Curated catalog skipped: ${error instanceof Error ? error.message : "unknown error"}`);
  }
  try {
    const pkg = await syncPackagesFromReference(db);
    notes.push(
      `Packages: ${pkg.updated} component values fixed, ${pkg.mergedProfiles} duplicate library profiles removed.`,
    );
  } catch (error) {
    notes.push(`Package sync skipped: ${error instanceof Error ? error.message : "unknown error"}`);
  }
  try {
    const bat = await mergeDuplicateBatteryCells(db);
    if (bat.removed > 0) notes.push(`Merged ${bat.merged} battery groups; removed ${bat.removed} duplicate cells.`);
  } catch {
    notes.push("Battery merge skipped.");
  }
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS lab_metadata (
      key text PRIMARY KEY,
      value text,
      updated_at timestamptz NOT NULL DEFAULT now()
    )
  `);
  await db.execute(sql`
    INSERT INTO lab_metadata (key, value, updated_at)
    VALUES ('last_enrichment', ${new Date().toISOString()}, now())
    ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = EXCLUDED.updated_at
  `);
  return notes;
}