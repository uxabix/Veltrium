"use server";

import { redirect } from "next/navigation";
import { getDb } from "@/db/client";
import { assertLabAccess } from "@/server/access";
import { failureMessage, isNextRedirect } from "@/server/action";
import { deleteChemistry, saveChemistry } from "@/server/chemistries";
import { AppError } from "@/server/errors";

function withParams(path: string, params: Record<string, string | undefined>) {
  const url = new URL(path || "/chemistries", "http://parts.local");
  for (const [key, value] of Object.entries(params)) {
    if (value) url.searchParams.set(key, value);
    else url.searchParams.delete(key);
  }
  return `${url.pathname}${url.search}`;
}

function back(returnTo: string, error: unknown): never {
  if (isNextRedirect(error)) throw error;
  redirect(withParams(returnTo, { error: failureMessage(error), notice: undefined }));
}

export async function saveChemistryAction(formData: FormData) {
  await assertLabAccess();
  const returnTo = String(formData.get("returnTo") || "/chemistries");
  const idValue = String(formData.get("id") || "");
  try {
    const id = await saveChemistry(await getDb(), {
      id: idValue ? Number(idValue) : null,
      name: String(formData.get("name") || ""),
      notes: String(formData.get("notes") || ""),
    });
    redirect(withParams(id && !idValue ? `/chemistries/${id}` : returnTo, { notice: "Chemistry saved", error: undefined }));
  } catch (error) {
    back(returnTo, error);
  }
}

export async function deleteChemistryAction(formData: FormData) {
  await assertLabAccess();
  const returnTo = String(formData.get("returnTo") || "/chemistries");
  try {
    if (formData.get("confirm") !== "yes") throw new AppError("Confirm the checkbox before deleting a chemistry.");
    await deleteChemistry(await getDb(), Number(formData.get("id")));
    redirect(withParams("/chemistries", { notice: "Chemistry deleted", error: undefined }));
  } catch (error) {
    back(returnTo, error);
  }
}
