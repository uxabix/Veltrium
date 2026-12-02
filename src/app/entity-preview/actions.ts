"use server";

import { getDb } from "@/db/client";
import { assertLabAccess } from "@/server/access";
import {
  loadEntityPreview,
  normalizeEntityPreviewKind,
  type EntityPreview,
  type EntityPreviewKind,
} from "@/server/entity-preview";

export async function entityPreviewAction(kind: string, id: string): Promise<EntityPreview | null> {
  await assertLabAccess();
  const normalized = normalizeEntityPreviewKind(kind);
  if (!normalized) return null;
  const num = Number(id);
  if (!Number.isInteger(num) || num <= 0) return null;
  return loadEntityPreview(await getDb(), normalized as EntityPreviewKind, num);
}