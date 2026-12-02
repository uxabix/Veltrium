import { sql } from "drizzle-orm";
import type { AppDatabase } from "@/db/client";

export async function onHandByComponent(db: AppDatabase) {
  const result = await db.execute(sql`
    select component_id, coalesce(sum(quantity), 0) as quantity
    from stock_lots
    group by component_id
  `);
  const rows = (Array.isArray(result) ? result : result.rows) as { component_id: number; quantity: string }[];
  return new Map(rows.map((row) => [Number(row.component_id), String(row.quantity)]));
}