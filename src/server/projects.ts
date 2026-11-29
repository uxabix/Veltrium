import { and, asc, eq, sql } from "drizzle-orm";
import type { AppDatabase } from "@/db/client";
import { bomLines, components, projects } from "@/db/schema";
import { AppError, ConflictError } from "./errors";
import { onHandByComponent } from "./inventory";
import { addNumbers, compareNumbers } from "./numeric";
import { bomLineSchema, projectSchema } from "./validators";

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
      notes: bomLines.notes,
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
  const onHand = await onHandByComponent(db);
  return {
    ...project,
    lines: lines.map((line) => {
      const available = onHand.get(line.componentId) ?? "0";
      const shortfall = compareNumbers(available, line.quantityRequired) < 0;
      return { ...line, onHand: available, shortfall };
    }),
  };
}

export async function saveProject(db: AppDatabase, id: number | null, input: unknown) {
  const parsed = projectSchema.parse(input);
  if (id) {
    if (!parsed.version) throw new AppError("Reload the page and try again.");
    const updated = await db
      .update(projects)
      .set({
        name: parsed.name,
        summary: parsed.summary,
        status: parsed.status,
        version: parsed.version + 1,
        updatedAt: new Date(),
      })
      .where(and(eq(projects.id, id), eq(projects.version, parsed.version)))
      .returning();
    if (updated.length === 0) throw new ConflictError();
    return updated[0];
  }
  const created = await db
    .insert(projects)
    .values({ name: parsed.name, summary: parsed.summary, status: parsed.status })
    .returning();
  return created[0];
}

export async function saveBomLine(db: AppDatabase, id: number | null, input: unknown) {
  const parsed = bomLineSchema.parse(input);
  if (id) {
    if (!parsed.version) throw new AppError("Reload the page and try again.");
    const updated = await db
      .update(bomLines)
      .set({
        quantityRequired: parsed.quantityRequired,
        referenceDesignators: parsed.referenceDesignators,
        notes: parsed.notes,
        version: parsed.version + 1,
        updatedAt: new Date(),
      })
      .where(and(eq(bomLines.id, id), eq(bomLines.version, parsed.version)))
      .returning();
    if (updated.length === 0) throw new ConflictError();
    return updated[0];
  }
  const created = await db
    .insert(bomLines)
    .values({
      projectId: parsed.projectId,
      componentId: parsed.componentId,
      quantityRequired: parsed.quantityRequired,
      referenceDesignators: parsed.referenceDesignators,
      notes: parsed.notes,
    })
    .returning();
  return created[0];
}

export async function removeBomLine(db: AppDatabase, id: number) {
  const removed = await db.delete(bomLines).where(eq(bomLines.id, id)).returning();
  if (removed.length === 0) throw new AppError("That BOM line no longer exists.");
}

export async function projectCoverage(db: AppDatabase) {
  const result = await db.execute(sql`
    select p.id,
           count(b.id)::int as lines,
           coalesce(sum(case when coalesce(stock.quantity, 0) < b.quantity_required then 1 else 0 end), 0)::int as short_lines
    from projects p
    left join bom_lines b on b.project_id = p.id
    left join (
      select component_id, sum(quantity) as quantity
      from stock_lots
      group by component_id
    ) stock on stock.component_id = b.component_id
    group by p.id
  `);
  const rows = (Array.isArray(result) ? result : result.rows) as { id: number; lines: number; short_lines: number }[];
  return new Map(rows.map((row) => [Number(row.id), { lines: Number(row.lines), shortLines: Number(row.short_lines) }]));
}

export function shortageAmount(required: string, available: string) {
  if (compareNumbers(available, required) >= 0) return "0";
  return addNumbers(required, `-${available}`);
}
