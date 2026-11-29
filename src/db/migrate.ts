import { readdirSync, readFileSync } from "fs";
import path from "path";
import { sql } from "drizzle-orm";
import type { AppDatabase } from "./client";

const MIGRATIONS_DIR = path.join(process.cwd(), "src", "db", "migrations");

export function splitSqlScript(script: string): string[] {
  const statements: string[] = [];
  let current = "";
  let dollarTag: string | null = null;

  const lines = script.split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (dollarTag === null && trimmed.startsWith("--")) continue;
    current += `${line}\n`;
    if (dollarTag) {
      if (trimmed.includes(dollarTag)) {
        dollarTag = null;
        if (trimmed.endsWith(";")) {
          const statement = current.trim();
          if (statement) statements.push(statement);
          current = "";
        }
      }
      continue;
    }
    const opener = trimmed.match(/\$[A-Za-z0-9_]*\$/);
    if (opener && trimmed.indexOf(opener[0]) === trimmed.lastIndexOf(opener[0])) {
      dollarTag = opener[0];
      continue;
    }
    if (trimmed.endsWith(";")) {
      const statement = current.trim();
      if (statement) statements.push(statement);
      current = "";
    }
  }

  const tail = current.trim();
  if (tail) statements.push(tail);
  return statements;
}

async function rowsOf(result: unknown): Promise<Record<string, unknown>[]> {
  if (Array.isArray(result)) return result as Record<string, unknown>[];
  if (result && typeof result === "object" && "rows" in result && Array.isArray(result.rows)) {
    return result.rows as Record<string, unknown>[];
  }
  return [];
}

export async function applyMigrations(db: AppDatabase): Promise<string[]> {
  await db.execute(sql.raw(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      id text PRIMARY KEY,
      applied_at timestamptz NOT NULL DEFAULT now()
    )
  `));

  const appliedResult = await db.execute(sql`select id from schema_migrations`);
  const appliedRows = await rowsOf(appliedResult);
  const applied = new Set(appliedRows.map((row) => String(row.id)));

  const files = readdirSync(MIGRATIONS_DIR)
    .filter((file) => file.endsWith(".sql"))
    .sort();

  const ran: string[] = [];
  for (const file of files) {
    if (applied.has(file)) continue;
    const script = readFileSync(path.join(MIGRATIONS_DIR, file), "utf8");
    const statements = splitSqlScript(script);
    await db.transaction(async (tx) => {
      for (const statement of statements) {
        await tx.execute(sql.raw(statement));
      }
      await tx.execute(sql`insert into schema_migrations (id) values (${file})`);
    });
    ran.push(file);
  }
  return ran;
}
