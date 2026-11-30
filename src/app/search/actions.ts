"use server";

import { getDb } from "@/db/client";
import { assertLabAccess } from "@/server/access";
import { searchLab, type SearchHit } from "@/server/search";

export async function searchLabAction(query: string): Promise<{ hits: SearchHit[]; interpretation: string }> {
  await assertLabAccess();
  const trimmed = query.trim();
  if (!trimmed) return { hits: [], interpretation: "" };
  return searchLab(await getDb(), trimmed, 6);
}
