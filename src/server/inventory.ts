import { and, asc, desc, eq, sql } from "drizzle-orm";
import type { AppDatabase } from "@/db/client";
import { components, physicalItems, stockLots, stockMovements, storageLocations } from "@/db/schema";
import { AppError, ConflictError } from "./errors";
import { addNumbers, compareNumbers, isNegative, isPositive, isZero } from "./numeric";
import { locationInputSchema, movementInputSchema, physicalItemSchema } from "./validators";

type Executor = Pick<AppDatabase, "select" | "insert" | "update" | "delete">;

async function assertNoLocationCycle(db: Executor, locationId: number | null, parentId: number | null) {
  let current = parentId;
  const seen = new Set<number>();
  while (current) {
    if (locationId && current === locationId) {
      throw new AppError("A location cannot be placed inside itself.");
    }
    if (seen.has(current)) throw new AppError("Location parents form a loop.");
    seen.add(current);
    const [row] = await db.select().from(storageLocations).where(eq(storageLocations.id, current));
    current = row?.parentId ?? null;
  }
}

export async function listLocations(db: AppDatabase) {
  return db.select().from(storageLocations).orderBy(asc(storageLocations.name));
}

export function locationPath(locations: { id: number; parentId: number | null; name: string }[], id: number) {
  const byId = new Map(locations.map((location) => [location.id, location]));
  const names: string[] = [];
  let current = byId.get(id);
  const seen = new Set<number>();
  while (current && !seen.has(current.id)) {
    seen.add(current.id);
    names.unshift(current.name);
    current = current.parentId ? byId.get(current.parentId) : undefined;
  }
  return names.join(" / ");
}

export async function createLocation(db: AppDatabase, input: unknown) {
  const parsed = locationInputSchema.parse(input);
  await assertNoLocationCycle(db, null, parsed.parentId);
  const created = await db
    .insert(storageLocations)
    .values({ name: parsed.name, description: parsed.description, parentId: parsed.parentId })
    .returning();
  return created[0];
}

export async function updateLocation(db: AppDatabase, id: number, input: unknown) {
  const parsed = locationInputSchema.parse(input);
  if (!parsed.version) throw new AppError("Reload the page and try again.");
  await assertNoLocationCycle(db, id, parsed.parentId);
  const updated = await db
    .update(storageLocations)
    .set({
      name: parsed.name,
      description: parsed.description,
      parentId: parsed.parentId,
      version: parsed.version + 1,
      updatedAt: new Date(),
    })
    .where(and(eq(storageLocations.id, id), eq(storageLocations.version, parsed.version)))
    .returning();
  if (updated.length === 0) throw new ConflictError();
  return updated[0];
}

export async function deleteLocation(db: AppDatabase, id: number) {
  const removed = await db.delete(storageLocations).where(eq(storageLocations.id, id)).returning();
  if (removed.length === 0) throw new AppError("That location no longer exists.");
}

async function applyDelta(
  tx: Executor,
  componentId: number,
  locationId: number,
  delta: string,
  expectedVersion?: number,
) {
  const [lot] = await tx
    .select()
    .from(stockLots)
    .where(and(eq(stockLots.componentId, componentId), eq(stockLots.locationId, locationId)))
    .for("update");

  if (!lot) {
    if (isNegative(delta) || isZero(delta)) {
      throw new AppError("There is no stock in that location to remove.");
    }
    if (expectedVersion !== undefined) throw new ConflictError();
    await tx.insert(stockLots).values({
      componentId,
      locationId,
      quantity: delta,
      minimumQuantity: "0",
    });
    return;
  }

  if (expectedVersion !== undefined && lot.version !== expectedVersion) throw new ConflictError();
  const next = addNumbers(lot.quantity, delta);
  if (isNegative(next)) throw new AppError("That movement would make the on-hand quantity negative.");
  const updated = await tx
    .update(stockLots)
    .set({ quantity: next, version: lot.version + 1, updatedAt: new Date() })
    .where(and(eq(stockLots.id, lot.id), eq(stockLots.version, lot.version)))
    .returning();
  if (updated.length === 0) throw new ConflictError();
}

export async function applyStockMovement(db: AppDatabase, input: unknown) {
  const parsed = movementInputSchema.parse(input);
  if (parsed.kind !== "adjust" && !isPositive(parsed.quantity)) {
    throw new AppError("Enter a quantity greater than zero.");
  }
  if (parsed.kind === "adjust" && isZero(parsed.quantity)) {
    throw new AppError("An adjustment cannot be zero.");
  }
  if ((parsed.kind === "receive" || parsed.kind === "adjust") && !parsed.toLocationId) {
    throw new AppError("Choose the location that receives the parts.");
  }
  if (parsed.kind === "consume" && !parsed.fromLocationId) {
    throw new AppError("Choose the location the parts leave.");
  }
  if (parsed.kind === "move" && (!parsed.fromLocationId || !parsed.toLocationId || parsed.fromLocationId === parsed.toLocationId)) {
    throw new AppError("Choose two different locations for a move.");
  }

  return db.transaction(async (tx) => {
    if (parsed.kind === "receive") {
      await applyDelta(tx, parsed.componentId, parsed.toLocationId!, parsed.quantity, parsed.toVersion);
    } else if (parsed.kind === "consume") {
      await applyDelta(tx, parsed.componentId, parsed.fromLocationId!, `-${parsed.quantity.replace(/^-/, "")}`, parsed.fromVersion);
    } else if (parsed.kind === "move") {
      const first = Math.min(parsed.fromLocationId!, parsed.toLocationId!);
      const second = Math.max(parsed.fromLocationId!, parsed.toLocationId!);
      const ordered = [first, second];
      for (const locationId of ordered) {
        if (locationId === parsed.fromLocationId) {
          await applyDelta(tx, parsed.componentId, locationId, `-${parsed.quantity.replace(/^-/, "")}`, parsed.fromVersion);
        } else {
          await applyDelta(tx, parsed.componentId, locationId, parsed.quantity.replace(/^-/, ""), parsed.toVersion);
        }
      }
    } else {
      await applyDelta(tx, parsed.componentId, parsed.toLocationId!, parsed.quantity, parsed.toVersion);
    }

    const inserted = await tx
      .insert(stockMovements)
      .values({
        kind: parsed.kind,
        componentId: parsed.componentId,
        fromLocationId: parsed.fromLocationId,
        toLocationId: parsed.toLocationId,
        quantity: parsed.quantity,
        note: parsed.note,
      })
      .returning();
    return inserted[0];
  });
}

export async function setMinimumQuantity(db: AppDatabase, lotId: number, version: number, minimumQuantity: string) {
  if (!/^\d+(\.\d+)?$/.test(minimumQuantity)) throw new AppError("Enter a minimum quantity of zero or more.");
  const updated = await db
    .update(stockLots)
    .set({ minimumQuantity, version: version + 1, updatedAt: new Date() })
    .where(and(eq(stockLots.id, lotId), eq(stockLots.version, version)))
    .returning();
  if (updated.length === 0) throw new ConflictError();
  return updated[0];
}

export async function listStock(db: AppDatabase) {
  const lots = await db
    .select({
      id: stockLots.id,
      quantity: stockLots.quantity,
      minimumQuantity: stockLots.minimumQuantity,
      version: stockLots.version,
      componentId: components.id,
      componentName: components.name,
      manufacturerPartNumber: components.manufacturerPartNumber,
      locationId: storageLocations.id,
      locationName: storageLocations.name,
      parentId: storageLocations.parentId,
    })
    .from(stockLots)
    .innerJoin(components, eq(components.id, stockLots.componentId))
    .innerJoin(storageLocations, eq(storageLocations.id, stockLots.locationId))
    .orderBy(asc(components.name), asc(storageLocations.name));

  const locations = await listLocations(db);
  return lots.map((lot) => {
    const out = isZero(lot.quantity);
    const low = !out && compareNumbers(lot.minimumQuantity, "0") > 0 && compareNumbers(lot.quantity, lot.minimumQuantity) <= 0;
    const stockLevel = (out ? "out" : low ? "low" : "ok") as "out" | "low" | "ok";
    return { ...lot, locationPath: locationPath(locations, lot.locationId), stockLevel };
  });
}

export async function listMovements(db: AppDatabase, limit = 50) {
  return db
    .select({
      id: stockMovements.id,
      kind: stockMovements.kind,
      quantity: stockMovements.quantity,
      note: stockMovements.note,
      createdAt: stockMovements.createdAt,
      componentName: components.name,
      manufacturerPartNumber: components.manufacturerPartNumber,
      fromLocationId: stockMovements.fromLocationId,
      toLocationId: stockMovements.toLocationId,
    })
    .from(stockMovements)
    .innerJoin(components, eq(components.id, stockMovements.componentId))
    .orderBy(desc(stockMovements.createdAt), desc(stockMovements.id))
    .limit(limit);
}

export async function onHandByComponent(db: AppDatabase) {
  const result = await db.execute(sql`
    select component_id, coalesce(sum(quantity), 0) as quantity
    from stock_lots
    group by component_id
  `);
  const rows = (Array.isArray(result) ? result : result.rows) as { component_id: number; quantity: string }[];
  return new Map(rows.map((row) => [Number(row.component_id), String(row.quantity)]));
}

export async function listPhysicalItems(db: AppDatabase) {
  return db
    .select({
      id: physicalItems.id,
      label: physicalItems.label,
      serialNumber: physicalItems.serialNumber,
      notes: physicalItems.notes,
      lifecycle: physicalItems.lifecycle,
      version: physicalItems.version,
      componentId: physicalItems.componentId,
      componentName: components.name,
      locationId: physicalItems.locationId,
      locationName: storageLocations.name,
    })
    .from(physicalItems)
    .leftJoin(components, eq(components.id, physicalItems.componentId))
    .leftJoin(storageLocations, eq(storageLocations.id, physicalItems.locationId))
    .orderBy(asc(physicalItems.label));
}

export async function savePhysicalItem(db: AppDatabase, id: number | null, input: unknown) {
  const parsed = physicalItemSchema.parse(input);
  if (id) {
    if (!parsed.version) throw new AppError("Reload the page and try again.");
    const updated = await db
      .update(physicalItems)
      .set({
        label: parsed.label,
        componentId: parsed.componentId,
        locationId: parsed.locationId,
        serialNumber: parsed.serialNumber,
        notes: parsed.notes,
        lifecycle: parsed.lifecycle,
        version: parsed.version + 1,
        updatedAt: new Date(),
      })
      .where(and(eq(physicalItems.id, id), eq(physicalItems.version, parsed.version)))
      .returning();
    if (updated.length === 0) throw new ConflictError();
    return updated[0];
  }
  const created = await db.insert(physicalItems).values(parsed).returning();
  return created[0];
}

export async function countLocations(db: AppDatabase) {
  const result = await db.execute(sql`select count(*)::int as count from storage_locations`);
  const rows = Array.isArray(result) ? result : result.rows;
  return Number(rows[0]?.count ?? 0);
}
