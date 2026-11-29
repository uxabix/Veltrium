"use server";

import { redirect } from "next/navigation";
import { getDb } from "@/db/client";
import { failureMessage, isNextRedirect } from "@/server/action";
import { AppError } from "@/server/errors";
import { removeBomLine, saveBomLine, saveProject } from "@/server/projects";

function fail(path: string, error: unknown): never {
  if (isNextRedirect(error)) throw error;
  redirect(`${path}?error=${encodeURIComponent(failureMessage(error))}`);
}

export async function saveProjectAction(formData: FormData) {
  const idValue = String(formData.get("id") || "");
  try {
    const saved = await saveProject(await getDb(), idValue ? Number(idValue) : null, Object.fromEntries(formData));
    if (!saved) throw new AppError("The project could not be saved.");
    redirect(`/projects/${saved.id}?notice=Project+saved`);
  } catch (error) {
    fail(idValue ? `/projects/${idValue}` : "/projects", error);
  }
}

export async function saveBomAction(formData: FormData) {
  const projectId = String(formData.get("projectId") || "");
  const idValue = String(formData.get("id") || "");
  try {
    await saveBomLine(await getDb(), idValue ? Number(idValue) : null, Object.fromEntries(formData));
    redirect(`/projects/${projectId}?notice=BOM+line+saved`);
  } catch (error) {
    fail(`/projects/${projectId}`, error);
  }
}

export async function removeBomAction(formData: FormData) {
  const projectId = String(formData.get("projectId") || "");
  try {
    if (formData.get("confirm") !== "yes") throw new AppError("Confirm the checkbox before removing a BOM line.");
    await removeBomLine(await getDb(), Number(formData.get("id")));
    redirect(`/projects/${projectId}?notice=BOM+line+removed`);
  } catch (error) {
    fail(`/projects/${projectId}`, error);
  }
}
