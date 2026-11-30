import { asc, eq, ilike, inArray, or } from "drizzle-orm";
import type { AppDatabase } from "@/db/client";
import { searchBySpecification } from "@/server/spec-search";
import {
  batteries,
  batteryModels,
  batteryPacks,
  componentAttributeValues,
  componentCategories,
  components,
  batteryChemistries,
  packageProfiles,
  physicalItems,
  projects,
  storageLocations,
  testInstruments,
  instrumentImages,
} from "@/db/schema";

export type SearchHit = {
  kind: string;
  title: string;
  detail: string;
  href: string;
  image?: string;
};

function pattern(query: string) {
  return `%${query.replace(/[\\%_]/g, "\\$&")}%`;
}

function detail(...parts: (string | null | undefined)[]) {
  return parts.map((part) => part?.trim() ?? "").filter(Boolean).join(" · ");
}

export async function searchLab(db: AppDatabase, rawQuery: string, perKind = 6): Promise<{ hits: SearchHit[]; interpretation: string }> {
  const query = rawQuery.trim();
  if (!query) return { hits: [], interpretation: "" };
  const specification = await searchBySpecification(db, query, Math.max(perKind, 8));
  const like = pattern(query);

  const [parts, specParts, categories, packages, chemistries, models, cells, packs, instruments, projectRows, locations, items] = await Promise.all([
    db
      .select({
        id: components.id,
        name: components.name,
        manufacturer: components.manufacturer,
        manufacturerPartNumber: components.manufacturerPartNumber,
        lifecycle: components.lifecycle,
        category: componentCategories.name,
      })
      .from(components)
      .leftJoin(componentCategories, eq(componentCategories.id, components.categoryId))
      .where(
        or(
          ilike(components.name, like),
          ilike(components.manufacturer, like),
          ilike(components.manufacturerPartNumber, like),
          ilike(components.description, like),
          ilike(components.notes, like),
          ilike(components.supplierPartNumber, like),
        ),
      )
      .orderBy(asc(components.name))
      .limit(perKind),
    db
      .select({
        id: components.id,
        name: components.name,
        manufacturer: components.manufacturer,
        manufacturerPartNumber: components.manufacturerPartNumber,
        lifecycle: components.lifecycle,
        category: componentCategories.name,
      })
      .from(components)
      .innerJoin(componentAttributeValues, eq(componentAttributeValues.componentId, components.id))
      .leftJoin(componentCategories, eq(componentCategories.id, components.categoryId))
      .where(ilike(componentAttributeValues.valueText, like))
      .orderBy(asc(components.name))
      .limit(perKind),
    db
      .select({ id: componentCategories.id, name: componentCategories.name, description: componentCategories.description })
      .from(componentCategories)
      .where(or(ilike(componentCategories.name, like), ilike(componentCategories.description, like)))
      .orderBy(asc(componentCategories.name))
      .limit(perKind),
    db
      .select({
        id: packageProfiles.id,
        name: packageProfiles.name,
        kind: packageProfiles.kind,
        dimensions: packageProfiles.dimensions,
        notes: packageProfiles.notes,
      })
      .from(packageProfiles)
      .where(or(ilike(packageProfiles.name, like), ilike(packageProfiles.dimensions, like), ilike(packageProfiles.notes, like)))
      .orderBy(asc(packageProfiles.name))
      .limit(perKind),
    db
      .select({ id: batteryChemistries.id, name: batteryChemistries.name, notes: batteryChemistries.notes })
      .from(batteryChemistries)
      .where(or(ilike(batteryChemistries.name, like), ilike(batteryChemistries.notes, like)))
      .orderBy(asc(batteryChemistries.name))
      .limit(perKind),
    db
      .select({
        id: batteryModels.id,
        manufacturer: batteryModels.manufacturer,
        model: batteryModels.model,
        chemistry: batteryModels.chemistry,
        formFactor: batteryModels.formFactor,
      })
      .from(batteryModels)
      .where(
        or(
          ilike(batteryModels.manufacturer, like),
          ilike(batteryModels.model, like),
          ilike(batteryModels.chemistry, like),
          ilike(batteryModels.formFactor, like),
          ilike(batteryModels.notes, like),
        ),
      )
      .orderBy(asc(batteryModels.manufacturer), asc(batteryModels.model))
      .limit(perKind),
    db
      .select({
        id: batteries.id,
        code: batteries.code,
        status: batteries.status,
        manufacturer: batteryModels.manufacturer,
        model: batteryModels.model,
      })
      .from(batteries)
      .innerJoin(batteryModels, eq(batteryModels.id, batteries.batteryModelId))
      .where(
        or(
          ilike(batteries.code, like),
          ilike(batteries.notes, like),
          ilike(batteries.source, like),
          ilike(batteryModels.model, like),
          ilike(batteryModels.manufacturer, like),
        ),
      )
      .orderBy(asc(batteries.code))
      .limit(perKind),
    db
      .select({ id: batteryPacks.id, name: batteryPacks.name, notes: batteryPacks.notes })
      .from(batteryPacks)
      .where(or(ilike(batteryPacks.name, like), ilike(batteryPacks.notes, like)))
      .orderBy(asc(batteryPacks.name))
      .limit(perKind),
    db
      .select({ id: testInstruments.id, name: testInstruments.name, notes: testInstruments.notes })
      .from(testInstruments)
      .where(or(ilike(testInstruments.name, like), ilike(testInstruments.notes, like)))
      .orderBy(asc(testInstruments.name))
      .limit(perKind),
    db
      .select({ id: projects.id, name: projects.name, status: projects.status, summary: projects.summary })
      .from(projects)
      .where(or(ilike(projects.name, like), ilike(projects.summary, like), ilike(projects.notes, like)))
      .orderBy(asc(projects.name))
      .limit(perKind),
    db
      .select({ id: storageLocations.id, name: storageLocations.name, description: storageLocations.description })
      .from(storageLocations)
      .where(or(ilike(storageLocations.name, like), ilike(storageLocations.description, like)))
      .orderBy(asc(storageLocations.name))
      .limit(perKind),
    db
      .select({
        id: physicalItems.id,
        label: physicalItems.label,
        serialNumber: physicalItems.serialNumber,
        componentId: physicalItems.componentId,
      })
      .from(physicalItems)
      .where(or(ilike(physicalItems.label, like), ilike(physicalItems.serialNumber, like), ilike(physicalItems.notes, like)))
      .orderBy(asc(physicalItems.label))
      .limit(perKind),
  ]);

  const instrumentThumb = new Map<number, string>();
  if (instruments.length > 0) {
    const pictures = await db
      .select()
      .from(instrumentImages)
      .where(inArray(instrumentImages.instrumentId, instruments.map((instrument) => instrument.id)))
      .orderBy(asc(instrumentImages.id));
    for (const picture of pictures) {
      if (!instrumentThumb.has(picture.instrumentId)) instrumentThumb.set(picture.instrumentId, picture.url);
    }
  }

  const seenParts = new Set<number>();
  const partHits = [...parts, ...specParts].filter((part) => {
    if (seenParts.has(part.id)) return false;
    seenParts.add(part.id);
    return true;
  }).slice(0, perKind);

  const hits: SearchHit[] = [
    ...partHits.map((part) => ({
      kind: "Part",
      title: part.name,
      detail: detail(part.manufacturer, part.manufacturerPartNumber, part.category, part.lifecycle === "archived" ? "Archived" : ""),
      href: `/catalog/${part.id}`,
    })),
    ...categories.map((category) => ({
      kind: "Category",
      title: category.name,
      detail: category.description,
      href: `/catalog?category=${category.id}`,
    })),
    ...chemistries.map((chemistry) => ({
      kind: "Chemistry",
      title: chemistry.name,
      detail: chemistry.notes,
      href: `/chemistries/${chemistry.id}`,
    })),
    ...packages.map((profile) => ({
      kind: profile.kind === "battery" ? "Battery package" : "Package",
      title: profile.name,
      detail: detail(profile.dimensions, profile.notes),
      href: `${profile.kind === "battery" ? "/battery-packages" : "/packages"}/${profile.id}`,
    })),
    ...models.map((model) => ({
      kind: "Battery model",
      title: detail(model.manufacturer, model.model) || model.model,
      detail: detail(model.chemistry, model.formFactor),
      href: `/batteries#model-${model.id}`,
    })),
    ...cells.map((cell) => ({
      kind: "Cell",
      title: cell.code,
      detail: detail(cell.manufacturer, cell.model, cell.status.replace(/_/g, " ")),
      href: `/batteries/${cell.id}`,
    })),
    ...packs.map((pack) => ({
      kind: "Battery pack",
      title: pack.name,
      detail: pack.notes,
      href: "/batteries",
    })),
    ...instruments.map((instrument) => ({
      kind: "Instrument",
      title: instrument.name,
      detail: instrument.notes,
      href: `/instruments/${instrument.id}`,
      image: instrumentThumb.get(instrument.id),
    })),
    ...projectRows.map((project) => ({
      kind: "Project",
      title: project.name,
      detail: detail(project.status, project.summary),
      href: `/projects/${project.id}`,
    })),
    ...locations.map((location) => ({
      kind: "Location",
      title: location.name,
      detail: location.description,
      href: `/inventory?location=${location.id}`,
    })),
    ...items.map((item) => ({
      kind: "Item",
      title: item.label,
      detail: item.serialNumber ?? "",
      href: item.componentId ? `/catalog/${item.componentId}` : "/inventory",
    })),
  ];
  const seen = new Set(specification.hits.map((hit) => hit.href));
  const rest = hits.filter((hit) => !seen.has(hit.href));
  return { hits: [...specification.hits, ...rest], interpretation: specification.interpretation };
}
