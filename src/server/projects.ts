import { and, asc, desc, eq } from "drizzle-orm";
import type { AppDatabase } from "@/db/client";
import {
  bomLines,
  components,
  projectImages,
  projectMaterialEvents,
  projectReservations,
  projects,
  stockLots,
} from "@/db/schema";
import { markLabWrite } from "@/server/lab-write";
import { AppError, ConflictError } from "./errors";
import { applyStockMovement, listStock, onHandByComponent } from "./inventory";
import { addNumbers, compareNumbers, floorDivide, isZero } from "./numeric";
import { bomLineSchema, projectMaterialSchema, projectSchema } from "./validators";

type Reservation = { projectId: number; componentId: number; quantity: string };

function availableFor(projectId: number, componentId: number, onHand: Map<number, string>, reservations: Reservation[]) {
  const held = onHand.get(componentId) ?? "0";
  let reservedByOthers = "0";
  let reservedHere = "0";
  for (const row of reservations) {
    if (row.componentId !== componentId) continue;
    if (row.projectId === projectId) reservedHere = addNumbers(reservedHere, row.quantity);
    else reservedByOthers = addNumbers(reservedByOthers, row.quantity);
  }
  const available = addNumbers(held, `-${reservedByOthers}`);
  return {
    onHand: held,
    reservedHere,
    available: compareNumbers(available, "0") < 0 ? "0" : available,
  };
}

export function assembliesBuildable(lines: { optional: boolean; quantityRequired: string; available: string }[]) {
  const required = lines.filter((line) => !line.optional);
  if (required.length === 0) return null;
  return Math.min(...required.map((line) => floorDivide(line.available, line.quantityRequired)));
}

async function loadReservations(db: AppDatabase): Promise<Reservation[]> {
  const rows = await db.select().from(projectReservations);
  return rows.map((row) => ({ projectId: row.projectId, componentId: row.componentId, quantity: row.quantity }));
}

export async function listProjects(db: AppDatabase) {
  return db.select().from(projects).orderBy(asc(projects.name));
}

export async function getProject(db: AppDatabase, id: number) {
  const [project] = await db.select().from(projects).where(eq(projects.id, id));
  if (!project) return null;
  const lines = await db
    .select({
      id: bomLines.id,
      quantityRequired: bomLines.quantityRequired,
      referenceDesignators: bomLines.referenceDesignators,
      partValue: bomLines.partValue,
      footprint: bomLines.footprint,
      notes: bomLines.notes,
      optional: bomLines.optional,
      version: bomLines.version,
      componentId: components.id,
      componentName: components.name,
      manufacturer: components.manufacturer,
      manufacturerPartNumber: components.manufacturerPartNumber,
    })
    .from(bomLines)
    .innerJoin(components, eq(components.id, bomLines.componentId))
    .where(eq(bomLines.projectId, id))
    .orderBy(asc(components.manufacturerPartNumber), asc(components.name));
  const [onHand, reservations, stock, images, events] = await Promise.all([
    onHandByComponent(db),
    loadReservations(db),
    listStock(db),
    db.select().from(projectImages).where(eq(projectImages.projectId, id)).orderBy(asc(projectImages.id)),
    db
      .select({
        id: projectMaterialEvents.id,
        kind: projectMaterialEvents.kind,
        quantity: projectMaterialEvents.quantity,
        note: projectMaterialEvents.note,
        createdAt: projectMaterialEvents.createdAt,
        componentName: components.name,
        manufacturerPartNumber: components.manufacturerPartNumber,
      })
      .from(projectMaterialEvents)
      .leftJoin(components, eq(components.id, projectMaterialEvents.componentId))
      .where(eq(projectMaterialEvents.projectId, id))
      .orderBy(desc(projectMaterialEvents.createdAt), desc(projectMaterialEvents.id))
      .limit(40),
  ]);
  const detailed = lines.map((line) => {
    const amounts = availableFor(id, line.componentId, onHand, reservations);
    const shortfall = compareNumbers(amounts.available, line.quantityRequired) < 0;
    const locations = stock
      .filter((lot) => lot.componentId === line.componentId && compareNumbers(lot.quantity, "0") > 0)
      .map((lot) => ({ id: lot.locationId, path: lot.locationPath, quantity: lot.quantity, unit: lot.unit }));
    return { ...line, ...amounts, shortfall, locations };
  });
  return {
    ...project,
    images,
    events,
    lines: detailed,
    assemblies: assembliesBuildable(detailed),
    shortRequired: detailed.filter((line) => !line.optional && line.shortfall).length,
  };
}

export async function saveProject(db: AppDatabase, id: number | null, input: unknown) {
  const parsed = projectSchema.parse(input);
  const values = {
    name: parsed.name,
    summary: parsed.summary,
    notes: parsed.notes,
    status: parsed.status,
    startedOn: parsed.startedOn,
    dueOn: parsed.dueOn,
  };
  if (id) {
    if (!parsed.version) throw new AppError("Reload the page and try again.");
    const updated = await db
      .update(projects)
      .set({ ...values, version: parsed.version + 1, updatedAt: new Date() })
      .where(and(eq(projects.id, id), eq(projects.version, parsed.version)))
      .returning();
    if (updated.length === 0) throw new ConflictError();
    markLabWrite(db);
    return updated[0];
  }
  const created = await db.insert(projects).values(values).returning();
  markLabWrite(db);
  return created[0];
}

export async function saveBomLine(db: AppDatabase, id: number | null, input: unknown) {
  const parsed = bomLineSchema.parse(input);
  const values = {
    quantityRequired: parsed.quantityRequired,
    referenceDesignators: parsed.referenceDesignators,
    partValue: parsed.partValue,
    footprint: parsed.footprint,
    notes: parsed.notes,
    optional: parsed.optional,
  };
  if (id) {
    if (!parsed.version) throw new AppError("Reload the page and try again.");
    const updated = await db
      .update(bomLines)
      .set({ ...values, version: parsed.version + 1, updatedAt: new Date() })
      .where(and(eq(bomLines.id, id), eq(bomLines.version, parsed.version)))
      .returning();
    if (updated.length === 0) throw new ConflictError();
    markLabWrite(db);
    return updated[0];
  }
  const created = await db
    .insert(bomLines)
    .values({ projectId: parsed.projectId, componentId: parsed.componentId, ...values })
    .returning();
  markLabWrite(db);
  return created[0];
}

export async function removeBomLine(db: AppDatabase, id: number) {
  const [line] = await db.select().from(bomLines).where(eq(bomLines.id, id));
  if (!line) throw new AppError("That BOM line no longer exists.");
  const events = await db.select({ id: projectMaterialEvents.id }).from(projectMaterialEvents).where(eq(projectMaterialEvents.bomLineId, id));
  if (events.length > 0) {
    throw new AppError("This BOM line has allocation or consumption history, so it stays on the project.");
  }
  const siblings = await db
    .select()
    .from(bomLines)
    .where(and(eq(bomLines.projectId, line.projectId), eq(bomLines.componentId, line.componentId)));
  if (siblings.length === 1) {
    const [reservation] = await db
      .select()
      .from(projectReservations)
      .where(and(eq(projectReservations.projectId, line.projectId), eq(projectReservations.componentId, line.componentId)));
    if (reservation && compareNumbers(reservation.quantity, "0") > 0) {
      throw new AppError("Release the reserved quantity before removing the only BOM line for this part.");
    }
  }
  const removed = await db.delete(bomLines).where(eq(bomLines.id, id)).returning();
  if (removed.length === 0) throw new AppError("That BOM line no longer exists.");
  markLabWrite(db);
}

async function setReservation(db: AppDatabase, projectId: number, componentId: number, quantity: string) {
  const [row] = await db
    .select()
    .from(projectReservations)
    .where(and(eq(projectReservations.projectId, projectId), eq(projectReservations.componentId, componentId)))
    .for("update");
  if (!row) {
    if (isZero(quantity)) return;
    await db.insert(projectReservations).values({ projectId, componentId, quantity });
    return;
  }
  const updated = await db
    .update(projectReservations)
    .set({ quantity, version: row.version + 1, updatedAt: new Date() })
    .where(and(eq(projectReservations.id, row.id), eq(projectReservations.version, row.version)))
    .returning();
  if (updated.length === 0) throw new ConflictError();
}

export async function allocateToProject(db: AppDatabase, input: unknown) {
  const parsed = projectMaterialSchema.parse(input);
  await db.transaction(async (tx) => {
    const database = tx as unknown as AppDatabase;
    const onHand = await onHandByComponent(database);
    const reservations = await loadReservations(database);
    const amounts = availableFor(parsed.projectId, parsed.componentId, onHand, reservations);
    const free = addNumbers(amounts.available, `-${amounts.reservedHere}`);
    if (compareNumbers(parsed.quantity, free) > 0) {
      throw new AppError("That quantity is not free to reserve. Other projects or the on-hand balance do not leave enough.");
    }
    await setReservation(database, parsed.projectId, parsed.componentId, addNumbers(amounts.reservedHere, parsed.quantity));
    await database.insert(projectMaterialEvents).values({
      projectId: parsed.projectId,
      componentId: parsed.componentId,
      bomLineId: parsed.bomLineId,
      kind: "allocate",
      quantity: parsed.quantity,
      note: parsed.note,
    });
  });
  markLabWrite(db);
}

export async function releaseFromProject(db: AppDatabase, input: unknown) {
  const parsed = projectMaterialSchema.parse(input);
  await db.transaction(async (tx) => {
    const database = tx as unknown as AppDatabase;
    const reservations = await loadReservations(database);
    const own = reservations
      .filter((row) => row.projectId === parsed.projectId && row.componentId === parsed.componentId)
      .reduce((sum, row) => addNumbers(sum, row.quantity), "0");
    if (compareNumbers(parsed.quantity, own) > 0) throw new AppError("You cannot release more than this project has reserved.");
    await setReservation(database, parsed.projectId, parsed.componentId, addNumbers(own, `-${parsed.quantity}`));
    await database.insert(projectMaterialEvents).values({
      projectId: parsed.projectId,
      componentId: parsed.componentId,
      bomLineId: parsed.bomLineId,
      kind: "release",
      quantity: parsed.quantity,
      note: parsed.note,
    });
  });
  markLabWrite(db);
}

export async function consumeForProject(db: AppDatabase, input: unknown) {
  const parsed = projectMaterialSchema.parse(input);
  if (!parsed.locationId) throw new AppError("Choose the location the parts leave.");
  await db.transaction(async (tx) => {
    const database = tx as unknown as AppDatabase;
    const [lot] = await database
      .select()
      .from(stockLots)
      .where(and(eq(stockLots.componentId, parsed.componentId), eq(stockLots.locationId, parsed.locationId!)));
    const movement = await applyStockMovement(database, {
      kind: "consume",
      componentId: String(parsed.componentId),
      fromLocationId: String(parsed.locationId),
      quantity: parsed.quantity,
      unit: lot?.unit ?? "pcs",
      note: parsed.note || "Consumed by a project",
    });
    if (!movement) throw new AppError("The stock movement was not recorded.");
    const reservations = await loadReservations(database);
    const own = reservations
      .filter((row) => row.projectId === parsed.projectId && row.componentId === parsed.componentId)
      .reduce((sum, row) => addNumbers(sum, row.quantity), "0");
    const released = compareNumbers(parsed.quantity, own) <= 0 ? parsed.quantity : own;
    if (!isZero(released)) {
      await setReservation(database, parsed.projectId, parsed.componentId, addNumbers(own, `-${released}`));
    }
    await database.insert(projectMaterialEvents).values({
      projectId: parsed.projectId,
      componentId: parsed.componentId,
      bomLineId: parsed.bomLineId,
      kind: "consume",
      quantity: parsed.quantity,
      locationId: parsed.locationId,
      stockMovementId: movement.id,
      note: parsed.note,
    });
  });
  markLabWrite(db);
}

export async function addProjectImage(db: AppDatabase, projectId: number, url: string, caption: string) {
  const trimmed = url.trim();
  if (!/^https?:\/\//i.test(trimmed)) throw new AppError("Enter an http or https image URL.");
  const created = await db.insert(projectImages).values({ projectId, url: trimmed, caption: caption.trim() }).returning();
  markLabWrite(db);
  return created[0];
}

export async function removeProjectImage(db: AppDatabase, projectId: number, imageId: number) {
  const removed = await db
    .delete(projectImages)
    .where(and(eq(projectImages.id, imageId), eq(projectImages.projectId, projectId)))
    .returning();
  if (removed.length === 0) throw new AppError("That image no longer exists.");
  markLabWrite(db);
}

export async function projectCoverage(db: AppDatabase) {
  const [allProjects, allLines, onHand, reservations] = await Promise.all([
    listProjects(db),
    db.select().from(bomLines),
    onHandByComponent(db),
    loadReservations(db),
  ]);
  const map = new Map<number, { lines: number; shortLines: number; assemblies: number | null }>();
  for (const project of allProjects) {
    const lines = allLines
      .filter((line) => line.projectId === project.id)
      .map((line) => {
        const amounts = availableFor(project.id, line.componentId, onHand, reservations);
        return { optional: line.optional, quantityRequired: line.quantityRequired, available: amounts.available, shortfall: compareNumbers(amounts.available, line.quantityRequired) < 0 };
      });
    map.set(project.id, {
      lines: lines.length,
      shortLines: lines.filter((line) => !line.optional && line.shortfall).length,
      assemblies: assembliesBuildable(lines),
    });
  }
  return map;
}

export function shortageAmount(required: string, available: string) {
  if (compareNumbers(available, required) >= 0) return "0";
  return addNumbers(required, `-${available}`);
}
