import { asc, eq, sql } from "drizzle-orm";
import type { AppDatabase } from "@/db/client";
import { batteries, batteryChemistries, batteryModels } from "@/db/schema";
import { markLabWrite } from "@/server/lab-write";
import { AppError } from "./errors";

export async function listChemistries(db: AppDatabase) {
  return db.select().from(batteryChemistries).orderBy(asc(batteryChemistries.name));
}

export async function getChemistry(db: AppDatabase, id: number) {
  const [chemistry] = await db.select().from(batteryChemistries).where(eq(batteryChemistries.id, id));
  return chemistry ?? null;
}

export async function findChemistryByName(db: AppDatabase, name: string) {
  const trimmed = name.trim().toLowerCase();
  if (!trimmed) return null;
  const [chemistry] = await db
    .select()
    .from(batteryChemistries)
    .where(sql`lower(${batteryChemistries.name}) = ${trimmed}`);
  return chemistry ?? null;
}

/** Returns the catalog name. Creates a row when the name is new. Fills notes only while they are still empty. */
export async function rememberChemistry(db: AppDatabase, name: string, notes: string) {
  const trimmed = name.trim();
  if (!trimmed) return "";
  const note = notes.trim();
  const existing = await findChemistryByName(db, trimmed);
  if (existing) {
    if (note && !existing.notes.trim()) {
      await db
        .update(batteryChemistries)
        .set({ notes: note, updatedAt: new Date() })
        .where(eq(batteryChemistries.id, existing.id));
    }
    return existing.name;
  }
  const created = await db.insert(batteryChemistries).values({ name: trimmed, notes: note }).returning();
  return created[0]?.name ?? trimmed;
}

export async function saveChemistry(db: AppDatabase, input: { id: number | null; name: string; notes: string }) {
  const name = input.name.trim();
  if (!name) throw new AppError("Enter a chemistry name.");
  const notes = input.notes.trim();
  const clash = await findChemistryByName(db, name);

  if (input.id) {
    const current = await getChemistry(db, input.id);
    if (!current) throw new AppError("That chemistry was not found.");
    if (clash && clash.id !== current.id) throw new AppError("A chemistry with this name already exists.");
    await db.update(batteryChemistries).set({ name, notes, updatedAt: new Date() }).where(eq(batteryChemistries.id, current.id));
    if (current.name.toLowerCase() !== name.toLowerCase() || current.name !== name) {
      await db
        .update(batteryModels)
        .set({ chemistry: name, updatedAt: new Date() })
        .where(sql`lower(${batteryModels.chemistry}) = ${current.name.toLowerCase()}`);
    }
    markLabWrite(db);
    return current.id;
  }

  if (clash) throw new AppError("A chemistry with this name already exists. Edit it in the list.");
  const created = await db.insert(batteryChemistries).values({ name, notes }).returning();
  markLabWrite(db);
  return created[0]?.id ?? null;
}

export async function deleteChemistry(db: AppDatabase, id: number) {
  const current = await getChemistry(db, id);
  if (!current) throw new AppError("That chemistry was not found.");
  await db.delete(batteryChemistries).where(eq(batteryChemistries.id, id));
  markLabWrite(db);
}

export async function listChemistryModels(db: AppDatabase, name: string) {
  const sameName = name.trim().toLowerCase();
  const models = await db
    .select({
      id: batteryModels.id,
      manufacturer: batteryModels.manufacturer,
      model: batteryModels.model,
      formFactor: batteryModels.formFactor,
      nominalVoltageV: batteryModels.nominalVoltageV,
      nominalCapacityMah: batteryModels.nominalCapacityMah,
    })
    .from(batteryModels)
    .where(sql`lower(${batteryModels.chemistry}) = ${sameName}`)
    .orderBy(asc(batteryModels.manufacturer), asc(batteryModels.model));
  const cells = await db
    .select({
      id: batteries.id,
      code: batteries.code,
      model: batteryModels.model,
    })
    .from(batteries)
    .innerJoin(batteryModels, eq(batteryModels.id, batteries.batteryModelId))
    .where(sql`lower(${batteryModels.chemistry}) = ${sameName}`)
    .orderBy(asc(batteries.code));
  return { models, cells };
}
