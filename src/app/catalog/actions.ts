"use server";

import { redirect } from "next/navigation";
import { getDb } from "@/db/client";
import { assertLabAccess } from "@/server/access";
import { failureMessage, isNextRedirect } from "@/server/action";
import { rememberComponentPackage } from "@/server/packages";
import {
  createAttributeDefinition,
  updateAttributeDefinition,
  createCategory,
  createComponent,
  deleteComponent,
  saveComponentAttributes,
  updateComponent,
} from "@/server/catalog";

function back(path: string, error: unknown): never {
  if (isNextRedirect(error)) throw error;
  redirect(`${path}${path.includes("?") ? "&" : "?"}error=${encodeURIComponent(failureMessage(error))}`);
}

export async function createCategoryAction(formData: FormData) {
  await assertLabAccess();
  const returnTo = String(formData.get("returnTo") || "/catalog");
  const rawParentId = String(formData.get("parentId") || "").trim();
  const parentId = rawParentId ? Number(rawParentId) : null;
  try {
    await createCategory(
      await getDb(),
      String(formData.get("name") || ""),
      String(formData.get("description") || ""),
      parentId,
    );
    redirect(`${returnTo}${returnTo.includes("?") ? "&" : "?"}notice=Category+saved`);
  } catch (error) {
    back(returnTo, error);
  }
}

export async function createComponentAction(formData: FormData) {
  await assertLabAccess();
  try {
    const db = await getDb();
    const created = await createComponent(db, Object.fromEntries(formData));
    if (!created) throw new Error("The component could not be saved.");
    try {
      const entries = [...formData.entries()]
        .filter(([key, value]) => key.startsWith("attr_") && String(value).trim() !== "")
        .map(([key, value]) => ({ definitionId: Number(key.slice(5)), value: String(value) }));
      if (entries.length) await saveComponentAttributes(db, created.id, created.version, entries);
      await rememberComponentPackage(db, created.id, formData);
    } catch (error) {
      if (isNextRedirect(error)) throw error;
      redirect(`/catalog/${created.id}?error=${encodeURIComponent(failureMessage(error))}`);
    }
    redirect(`/catalog/${created.id}?notice=Component+saved`);
  } catch (error) {
    back("/catalog/new", error);
  }
}

export async function updateComponentAction(formData: FormData) {
  await assertLabAccess();
  const id = Number(formData.get("id"));
  try {
    const db = await getDb();
    const updated = await updateComponent(db, id, Object.fromEntries(formData));
    if (!updated) throw new Error("The component could not be saved.");
    const entries = [...formData.entries()]
      .filter(([key]) => key.startsWith("attr_"))
      .map(([key, value]) => ({ definitionId: Number(key.slice(5)), value: String(value) }));
    if (entries.length) await saveComponentAttributes(db, id, updated.version, entries);
    await rememberComponentPackage(db, id, formData);
    redirect(`/catalog/${id}?notice=Component+saved`);
  } catch (error) {
    back(`/catalog/${id}`, error);
  }
}

export async function createAttributeAction(formData: FormData) {
  await assertLabAccess();
  try {
    await createAttributeDefinition(await getDb(), Object.fromEntries(formData));
    redirect("/catalog/attributes?notice=Specification+saved");
  } catch (error) {
    back("/catalog/attributes", error);
  }
}

export async function updateAttributeAction(formData: FormData) {
  await assertLabAccess();
  try {
    await updateAttributeDefinition(await getDb(), Number(formData.get("id")), Object.fromEntries(formData));
    redirect("/catalog/attributes?notice=Specification+updated");
  } catch (error) {
    back("/catalog/attributes", error);
  }
}

export async function deleteComponentAction(formData: FormData) {
  await assertLabAccess();
  const id = Number(formData.get("id"));
  try {
    if (formData.get("confirm") !== "yes") {
      throw new Error("Tick Confirm before deleting a component.");
    }
    await deleteComponent(await getDb(), id);
    redirect("/catalog?notice=Component+deleted");
  } catch (error) {
    back(`/catalog/${id}`, error);
  }
}
