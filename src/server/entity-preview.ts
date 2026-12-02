import { eq } from "drizzle-orm";
import type { AppDatabase } from "@/db/client";
import { batteryModels } from "@/db/schema";
import { specPlacement } from "@/lib/spec-groups";
import { getComponent, listAttributeDefinitions } from "@/server/catalog";
import { computeBatteryAnalytics, getBattery, listModelAttributes } from "@/server/batteries";
import { componentPackageThumbs, listPackageProfiles, lookupPackageThumb, packageThumbByName } from "@/server/packages";
import { onHandByComponent } from "@/server/stock-totals";

export type EntityPreviewKind = "part" | "cell" | "model";

export type EntityPreviewLine = { label: string; value: string };

export type EntityPreview = {
  kind: EntityPreviewKind;
  kindLabel: string;
  title: string;
  subtitle?: string;
  imageUrl?: string | null;
  href: string;
  lines: EntityPreviewLine[];
  specs?: string[];
  note?: string;
};

function formatAttrValue(value: {
  dataType: string;
  valueNumber: string | null;
  valueText: string | null;
  valueBoolean: boolean | null;
  unit: string | null;
}) {
  if (value.dataType === "number") return [value.valueNumber, value.unit].filter(Boolean).join(" ");
  if (value.dataType === "boolean") {
    if (value.valueBoolean === true) return "Yes";
    if (value.valueBoolean === false) return "No";
    return "";
  }
  return value.valueText ?? "";
}

export function normalizeEntityPreviewKind(raw: string | undefined | null): EntityPreviewKind | null {
  const kind = (raw ?? "").trim().toLowerCase();
  if (kind === "part" || kind === "component") return "part";
  if (kind === "cell" || kind === "battery") return "cell";
  if (kind === "model" || kind === "battery_model") return "model";
  return null;
}

export async function loadEntityPreview(db: AppDatabase, kind: EntityPreviewKind, id: number): Promise<EntityPreview | null> {
  if (!Number.isInteger(id) || id <= 0) return null;
  if (kind === "part") return previewPart(db, id);
  if (kind === "cell") return previewCell(db, id);
  return previewModel(db, id);
}

async function previewPart(db: AppDatabase, id: number): Promise<EntityPreview | null> {
  const component = await getComponent(db, id);
  if (!component) return null;
  const [thumbs, onHandMap] = await Promise.all([componentPackageThumbs(db, [id]), onHandByComponent(db)]);
  const specs = component.values
    .map((value) => {
      const text = formatAttrValue(value);
      return { text, place: specPlacement(value) };
    })
    .filter((value) => value.text)
    .sort((a, b) => a.place.sort - b.place.sort)
    .map((value) => value.text)
    .slice(0, 12);
  const lines: EntityPreviewLine[] = [
    { label: "Category", value: component.categoryName ?? "—" },
    { label: "On hand", value: String(onHandMap.get(id) ?? 0) },
    { label: "Lifecycle", value: component.lifecycle },
  ].filter((line) => line.value && line.value !== "—");
  return {
    kind: "part",
    kindLabel: "Part",
    title: component.name,
    subtitle: [component.manufacturer, component.manufacturerPartNumber].filter(Boolean).join(" · ") || undefined,
    imageUrl: component.imageUrl || thumbs.get(id),
    href: `/catalog/${id}`,
    lines,
    specs,
    note: component.description?.trim() || undefined,
  };
}

async function previewCell(db: AppDatabase, id: number): Promise<EntityPreview | null> {
  const battery = await getBattery(db, id);
  if (!battery) return null;
  const analytics = computeBatteryAnalytics(battery.baselineTestId, battery.tests);
  const [batteryPackages] = await Promise.all([listPackageProfiles(db, "battery")]);
  const thumb = battery.photoUrl || lookupPackageThumb(packageThumbByName(batteryPackages), battery.formFactor);
  const lines: EntityPreviewLine[] = [
    { label: "Model", value: `${battery.manufacturer} ${battery.model}`.trim() },
    { label: "Chemistry", value: battery.chemistry || "—" },
    { label: "Form factor", value: battery.formFactor || "—" },
    { label: "Location", value: battery.locationName || "—" },
    { label: "Status", value: battery.status },
    { label: "Nominal", value: [battery.nominalVoltageV ? `${battery.nominalVoltageV} V` : "", battery.nominalCapacityMah ? `${battery.nominalCapacityMah} mAh` : ""].filter(Boolean).join(" · ") || "—" },
  ].filter((line) => line.value && line.value !== "—");
  if (analytics.latestVoltage?.voltageV) lines.push({ label: "Latest voltage", value: `${analytics.latestVoltage.voltageV} V` });
  if (analytics.latestCapacity?.capacityMah) lines.push({ label: "Latest capacity", value: `${analytics.latestCapacity.capacityMah} mAh` });
  if (analytics.retentionPct != null) lines.push({ label: "Retention", value: `${analytics.retentionPct}%` });
  return {
    kind: "cell",
    kindLabel: "Cell",
    title: battery.code,
    subtitle: battery.packGroup || undefined,
    imageUrl: thumb,
    href: `/batteries/${id}`,
    lines,
    note: battery.notes?.trim() || undefined,
  };
}

async function previewModel(db: AppDatabase, id: number): Promise<EntityPreview | null> {
  const [model] = await db.select().from(batteryModels).where(eq(batteryModels.id, id));
  if (!model) return null;
  const [attrs, definitions, batteryPackages] = await Promise.all([
    listModelAttributes(db, id),
    listAttributeDefinitions(db, "battery_model"),
    listPackageProfiles(db, "battery"),
  ]);
  const thumb = lookupPackageThumb(packageThumbByName(batteryPackages), model.formFactor);
  const defById = new Map(definitions.map((definition) => [definition.id, definition]));
  const specs = attrs
    .map((value) => {
      const definition = defById.get(value.definitionId);
      if (!definition) return "";
      const text = formatAttrValue({
        dataType: definition.dataType,
        valueNumber: value.valueNumber,
        valueText: value.valueText,
        valueBoolean: value.valueBoolean,
        unit: definition.unit,
      });
      return text ? `${definition.label}: ${text}` : "";
    })
    .filter(Boolean)
    .slice(0, 8);
  const lines: EntityPreviewLine[] = [
    { label: "Chemistry", value: model.chemistry || "—" },
    { label: "Form factor", value: model.formFactor || "—" },
    { label: "Nominal", value: [model.nominalVoltageV ? `${model.nominalVoltageV} V` : "", model.nominalCapacityMah ? `${model.nominalCapacityMah} mAh` : ""].filter(Boolean).join(" · ") || "—" },
  ].filter((line) => line.value && line.value !== "—");
  return {
    kind: "model",
    kindLabel: "Battery model",
    title: `${model.manufacturer} ${model.model}`.trim(),
    imageUrl: thumb,
    href: `/batteries#model-${id}`,
    lines,
    specs: specs.length ? specs : undefined,
    note: model.notes?.trim() || undefined,
  };
}