/**
 * Fix veltrium snapshot (3): merge duplicate battery cells, dedupe models,
 * apply curated bilingual descriptions + attributes. Optionally import into DB.
 */
import { readFileSync, readdirSync, writeFileSync } from "fs";
import path from "path";
import { createDatabase } from "../src/db/client";
import { applyMigrations } from "../src/db/migrate";
import { importSnapshot, parseSnapshot, snapshotToJson, type Snapshot } from "../src/server/snapshot";
import { bilingualDescription } from "./apply-bilingual-descriptions";

const DEFAULT_IN = "C:\\Users\\kiril\\Downloads\\veltrium-snapshot (3).json";
const DEFAULT_OUT = path.join(process.cwd(), "veltrium-snapshot-fixed.json");

type CuratedRow = { id: number; description?: string; descriptionEn?: string; category?: string; attributes?: Record<string, string> };

function cellBaseCode(code: string): string {
  const m = /^LI-(\d+)-\d+$/i.exec(code.trim());
  return m ? `LI-${m[1]}` : code.trim();
}

function normalizeMpn(value: string): string {
  return value.trim().toLowerCase();
}

function loadCatalogIdToMpn(): Map<number, string> {
  const indexPath = path.join(process.cwd(), "catalog-index.json");
  const index = JSON.parse(readFileSync(indexPath, "utf8")) as { id: number; mpn: string }[];
  return new Map(index.map((row) => [row.id, normalizeMpn(row.mpn)]));
}

function loadCuratedMaps() {
  const dir = path.join(process.cwd(), "scripts", "curated");
  const idToMpn = loadCatalogIdToMpn();

  const enByMpn = new Map<string, string>();
  try {
    const enRows = JSON.parse(readFileSync(path.join(dir, "description-en-by-id.json"), "utf8")) as { id: number; descriptionEn: string }[];
    for (const r of enRows) {
      const mpn = idToMpn.get(r.id);
      if (mpn) enByMpn.set(mpn, r.descriptionEn);
    }
  } catch {
  }

  const ruByMpn = new Map<string, string>();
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

  const attrsByMpn = new Map<string, Record<string, string>>();
  const descByMpn = new Map<string, string>();
  for (const file of readdirSync(dir).filter((f) => f.endsWith("-updates.json"))) {
    const rows = JSON.parse(readFileSync(path.join(dir, file), "utf8")) as CuratedRow[];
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
  return { enByMpn, ruByMpn, attrsByMpn, descByMpn };
}

function mergeBatteryModels(snapshot: Snapshot): void {
  const keeper = new Map<string, string>();
  for (const model of snapshot.batteryModels) {
    const key = `${model.manufacturer.trim().toLowerCase()}|${model.model.trim().toLowerCase()}`;
    if (!keeper.has(key)) keeper.set(key, model.ref);
  }
  const remap = new Map<string, string>();
  for (const model of snapshot.batteryModels) {
    const key = `${model.manufacturer.trim().toLowerCase()}|${model.model.trim().toLowerCase()}`;
    const kept = keeper.get(key)!;
    if (model.ref !== kept) remap.set(model.ref, kept);
  }
  snapshot.batteryModels = snapshot.batteryModels.filter((m) => !remap.has(m.ref));
  for (const cell of snapshot.batteries) {
    if (remap.has(cell.modelRef)) cell.modelRef = remap.get(cell.modelRef)!;
  }
}

function mergeDuplicateCells(snapshot: Snapshot): { cellsBefore: number; cellsAfter: number; tests: number } {
  const cellsBefore = snapshot.batteries.length;
  const groups = new Map<string, typeof snapshot.batteries>();
  for (const cell of snapshot.batteries) {
    const base = cellBaseCode(cell.code);
    const list = groups.get(base) ?? [];
    list.push(cell);
    groups.set(base, list);
  }

  const removeRefs = new Set<string>();
  const refRemap = new Map<string, string>();

  for (const [base, cells] of groups) {
    if (cells.length <= 1) {
      if (cells[0]) cells[0].code = base;
      continue;
    }
    cells.sort((a, b) => a.code.localeCompare(b.code, undefined, { numeric: true }));
    const primary = cells[0]!;
    primary.code = base;
    const primaryRef = primary.ref;
    for (let i = 1; i < cells.length; i++) {
      const dup = cells[i]!;
      refRemap.set(dup.ref, primaryRef);
      removeRefs.add(dup.ref);
    }
  }

  for (const test of snapshot.batteryTests) {
    if (refRemap.has(test.batteryRef)) test.batteryRef = refRemap.get(test.batteryRef)!;
  }
  for (const photo of snapshot.batteryPhotos) {
    if (refRemap.has(photo.batteryRef)) photo.batteryRef = refRemap.get(photo.batteryRef)!;
  }
  for (const cell of snapshot.batteries) {
    if (cell.baselineTestRef) continue;
  }
  for (const cell of snapshot.batteries) {
    if (!cell.baselineTestRef) continue;
    // baseline stays on test ref; primary cell wins below
  }

  snapshot.batteries = snapshot.batteries.filter((c) => !removeRefs.has(c.ref));

  for (const cell of snapshot.batteries) {
    const tests = snapshot.batteryTests.filter((t) => t.batteryRef === cell.ref);
    if (!tests.length) {
      cell.baselineTestRef = null;
      continue;
    }
    const capacity = tests
      .filter((t) => !t.voided && t.kind === "capacity" && t.capacityMah)
      .sort((a, b) => a.testedAt.localeCompare(b.testedAt));
    const baseline = capacity[0] ?? tests.sort((a, b) => a.testedAt.localeCompare(b.testedAt))[0];
    cell.baselineTestRef = baseline?.ref ?? null;
  }

  return { cellsBefore, cellsAfter: snapshot.batteries.length, tests: snapshot.batteryTests.length };
}

function applyCuratedCatalog(snapshot: Snapshot, maps: ReturnType<typeof loadCuratedMaps>): number {
  let touched = 0;
  for (const comp of snapshot.components) {
    const mpn = normalizeMpn(comp.manufacturerPartNumber || comp.name);
    const ru = maps.descByMpn.get(mpn) ?? maps.ruByMpn.get(mpn) ?? "";
    const en = maps.enByMpn.get(mpn) ?? "";
    if (ru || en) {
      const merged = bilingualDescription(en, ru);
      if (merged && merged !== comp.description) {
        comp.description = merged;
        touched++;
      }
    }
    const patch = maps.attrsByMpn.get(mpn);
    if (patch && Object.keys(patch).length) {
      const byCode = new Map(comp.attributes.map((a) => [a.code, a]));
      for (const [code, value] of Object.entries(patch)) {
        byCode.set(code, { code, value: value as string | number | boolean });
      }
      comp.attributes = [...byCode.values()];
    }
  }
  return touched;
}

async function main() {
  const args = process.argv.slice(2).filter((a) => !a.startsWith("-"));
  const doImport = process.argv.includes("--import");
  const input = args[0] ?? DEFAULT_IN;
  const output = args[1] ?? DEFAULT_OUT;

  const snapshot = parseSnapshot(readFileSync(input, "utf8"));
  const maps = loadCuratedMaps();

  const needsBatteryMerge = snapshot.batteries.some((c) => /^LI-\d+-\d+$/i.test(c.code.trim()));
  if (needsBatteryMerge) mergeBatteryModels(snapshot);
  const batteryStats = needsBatteryMerge
    ? mergeDuplicateCells(snapshot)
    : { cellsBefore: snapshot.batteries.length, cellsAfter: snapshot.batteries.length, tests: snapshot.batteryTests.length };
  const descTouched = applyCuratedCatalog(snapshot, maps);

  snapshot.exportedAt = new Date().toISOString();
  writeFileSync(output, snapshotToJson(snapshot), "utf8");

  console.log({
    input,
    output,
    batteryStats,
    duplicateModelsRemoved: 6 - snapshot.batteryModels.length,
    descriptionsUpdated: descTouched,
    packageProfilesWithImages: snapshot.packageProfiles.filter((p) => p.images.length).length,
  });

  if (doImport) {
    const db = await createDatabase();
    await applyMigrations(db);
    const report = await importSnapshot(db, snapshot);
    console.log("imported", report);
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});