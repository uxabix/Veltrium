/**
 * Audits and enriches all catalog components against the reference CSV.
 * Usage: npx tsx scripts/apply-catalog-enrichment.ts [--dry-run] [--csv path]
 */
import { writeFileSync } from "fs";
import { asc, eq } from "drizzle-orm";
import { createDatabase } from "../src/db/client";
import { applyMigrations } from "../src/db/migrate";
import { attributeDefinitions, componentAttributeValues, componentCategories, components } from "../src/db/schema";
import {
  getComponent,
  listCategories,
  saveComponentAttributes,
  updateComponent,
  deleteComponent,
} from "../src/server/catalog";
import { buildReferenceIndex, corePartKey, loadReferenceCsv } from "./enrich/parse-reference-csv";
import { resolveDatasheet } from "./enrich/datasheets";
import { normalizePackage, packageFromMpnBracket } from "./enrich/packages";
import { suggestCategory } from "./enrich/categories";
import { mapAuthenticity, mapSource, inferManufacturer } from "./enrich/authenticity";
import { buildDescription } from "./enrich/descriptions";
import { extraSpecs } from "./enrich/specs";

const args = process.argv.slice(2);
const dryRun = args.includes("--dry-run");
const csvArg = args.find((a) => a.startsWith("--csv="));
const csvPath =
  csvArg?.split("=").slice(1).join("=") ??
  "C:\\Users\\kiril\\Downloads\\ICs(Лист1) (4).csv";

type ChangeLog = {
  id: number;
  mpn: string;
  changes: string[];
};

async function main() {
  const db = await createDatabase();
  await applyMigrations(db);
  const refRows = loadReferenceCsv(csvPath);
  const refIndex = buildReferenceIndex(refRows);
  const categories = await listCategories(db);
  const catByName = new Map(categories.map((c) => [c.name, c.id]));
  const defs = await db.select().from(attributeDefinitions).where(eq(attributeDefinitions.subject, "component"));
  const defByCode = new Map(defs.map((d) => [d.code, d.id]));

  const rows = await db.select().from(components).orderBy(asc(components.id));
  const report: ChangeLog[] = [];
  let updated = 0;
  let deleted = 0;

  for (const row of rows) {
    const changes: string[] = [];

    if (!row.manufacturerPartNumber.trim() && row.name.trim().toLowerCase() === "test bjt") {
      if (!dryRun) {
        await deleteComponent(db, row.id);
      }
      deleted++;
      changes.push("deleted test placeholder");
      report.push({ id: row.id, mpn: row.name, changes });
      continue;
    }

    const full = await getComponent(db, row.id);
    if (!full) continue;

    const attrs: Record<string, string | boolean | null> = {};
    for (const v of full.values) {
      attrs[v.code] = v.valueText ?? (v.valueNumber != null ? String(v.valueNumber) : v.valueBoolean);
    }

    const core = corePartKey(row.manufacturerPartNumber, row.name);
    const ref =
      refIndex.get(core) ??
      refIndex.get(row.manufacturerPartNumber.trim().toUpperCase()) ??
      refIndex.get(row.name.trim().toUpperCase());

    const categoryName = full.categoryName?.split(" / ").pop() ?? null;
    const newCategory = suggestCategory(row.manufacturerPartNumber, row.name, categoryName);
    let categoryId = row.categoryId;
    if (newCategory && newCategory !== categoryName) {
      const id = catByName.get(newCategory);
      if (id) {
        categoryId = id;
        changes.push(`category: ${categoryName} → ${newCategory}`);
      }
    }

    const manufacturer =
      inferManufacturer(row.manufacturerPartNumber, categoryName, ref?.source ?? "") ??
      (row.manufacturer.trim() && row.manufacturer !== "Unspecified" ? null : null);
    const fixedMfr =
      inferManufacturer(row.manufacturerPartNumber, newCategory ?? categoryName, ref?.source ?? "") ??
      (row.manufacturer === "Unspecified" || !row.manufacturer.trim()
        ? inferManufacturer(row.manufacturerPartNumber, categoryName, ref?.source ?? "")
        : null);

    const refPkg = ref?.package ?? "";
    const bracketPkg = packageFromMpnBracket(row.manufacturerPartNumber);
    const normalizedPkg =
      bracketPkg ??
      normalizePackage(refPkg, row.manufacturerPartNumber, newCategory ?? categoryName, attrs.package as string);
    const attrUpdates: { code: string; value: string }[] = [];
    if (normalizedPkg && normalizedPkg !== attrs.package) {
      attrUpdates.push({ code: "package", value: normalizedPkg });
      changes.push(`package: ${attrs.package ?? "—"} → ${normalizedPkg}`);
    }

    const auth = mapAuthenticity(ref?.source ?? "", ref?.originality ?? "", attrs.authenticity as string);
    if (auth && auth !== attrs.authenticity) {
      attrUpdates.push({ code: "authenticity", value: auth });
      changes.push(`authenticity: ${attrs.authenticity ?? "—"} → ${auth}`);
    }

    const src = mapSource(ref?.source ?? "", attrs.source as string);
    if (src && src !== attrs.source) {
      attrUpdates.push({ code: "source", value: src });
      changes.push(`source → ${src}`);
    }

    for (const [code, value] of Object.entries(
      extraSpecs(core, newCategory ?? categoryName, attrs),
    )) {
      if (attrs[code] == null || attrs[code] === "") {
        attrUpdates.push({ code, value });
        changes.push(`+spec ${code}=${value}`);
      }
    }

    const datasheet =
      row.datasheetUrl ??
      resolveDatasheet(row.manufacturerPartNumber, row.name, newCategory ?? categoryName, fixedMfr ?? row.manufacturer);
    let newDatasheet = row.datasheetUrl;
    if (!row.datasheetUrl && datasheet) {
      newDatasheet = datasheet;
      changes.push(`datasheet added`);
    }

    const newDescription = buildDescription(row.description, ref?.description ?? "", newCategory ?? categoryName, row.manufacturerPartNumber);
    let newDesc = row.description;
    if (newDescription && newDescription !== row.description.trim()) {
      newDesc = newDescription;
      changes.push("description rewritten");
    }

    const newManufacturer = fixedMfr && (row.manufacturer === "Unspecified" || !row.manufacturer.trim()) ? fixedMfr : row.manufacturer;
    if (newManufacturer !== row.manufacturer && fixedMfr) {
      changes.push(`manufacturer: ${row.manufacturer || "—"} → ${fixedMfr}`);
    }

    const needsComponentUpdate =
      categoryId !== row.categoryId ||
      newDesc !== row.description ||
      newDatasheet !== row.datasheetUrl ||
      (fixedMfr && fixedMfr !== row.manufacturer);

    if (changes.length === 0) continue;

    report.push({ id: row.id, mpn: row.manufacturerPartNumber || row.name, changes });

    if (dryRun) {
      updated++;
      continue;
    }

    let version = row.version;
    if (needsComponentUpdate) {
      const updatedRow = await updateComponent(db, row.id, {
        categoryId: categoryId != null ? String(categoryId) : "",
        manufacturer: newManufacturer,
        manufacturerPartNumber: row.manufacturerPartNumber,
        name: row.name,
        description: newDesc,
        datasheetUrl: newDatasheet ?? "",
        imageUrl: row.imageUrl ?? "",
        notes: row.notes,
        supplierName: row.supplierName,
        supplierUrl: row.supplierUrl ?? "",
        supplierPartNumber: row.supplierPartNumber,
        lifecycle: row.lifecycle as "active" | "archived",
        version,
      });
      version = updatedRow.version;
    }

    if (attrUpdates.length > 0) {
      const entries = attrUpdates
        .map((u) => {
          const definitionId = defByCode.get(u.code);
          if (!definitionId) return null;
          return { definitionId, value: u.value };
        })
        .filter((e): e is { definitionId: number; value: string } => e !== null);
      if (entries.length) await saveComponentAttributes(db, row.id, version, entries);
    }

    updated++;
  }

  writeFileSync(
    "catalog-enrichment-report.json",
    JSON.stringify({ dryRun, updated, deleted, items: report }, null, 2),
    "utf8",
  );
  console.log(dryRun ? "[dry-run]" : "[applied]", { updated, deleted, touched: report.length });
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});