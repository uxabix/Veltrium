"use server";

import { redirect } from "next/navigation";
import { getDb } from "@/db/client";
import { assertLabAccess } from "@/server/access";
import { failureMessage, isNextRedirect } from "@/server/action";
import { AppError } from "@/server/errors";
import { addProjectImage, allocateToProject, consumeForProject, releaseFromProject, removeBomLine, removeProjectImage, saveBomLine, saveProject } from "@/server/projects";

function fail(path: string, error: unknown): never {
  if (isNextRedirect(error)) throw error;
  redirect(`${path}?error=${encodeURIComponent(failureMessage(error))}`);
}

export async function saveProjectAction(formData: FormData) {
  await assertLabAccess();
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
  await assertLabAccess();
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
  await assertLabAccess();
  const projectId = String(formData.get("projectId") || "");
  try {
    if (formData.get("confirm") !== "yes") throw new AppError("Confirm the checkbox before removing a BOM line.");
    await removeBomLine(await getDb(), Number(formData.get("id")));
    redirect(`/projects/${projectId}?notice=BOM+line+removed`);
  } catch (error) {
    fail(`/projects/${projectId}`, error);
  }
}

export async function allocateAction(formData: FormData) {
  await assertLabAccess();
  const projectId = String(formData.get("projectId") || "");
  try {
    await allocateToProject(await getDb(), Object.fromEntries(formData));
    redirect(`/projects/${projectId}?notice=Quantity+reserved`);
  } catch (error) {
    fail(`/projects/${projectId}`, error);
  }
}

export async function releaseAction(formData: FormData) {
  await assertLabAccess();
  const projectId = String(formData.get("projectId") || "");
  try {
    await releaseFromProject(await getDb(), Object.fromEntries(formData));
    redirect(`/projects/${projectId}?notice=Reservation+released`);
  } catch (error) {
    fail(`/projects/${projectId}`, error);
  }
}

export async function consumeAction(formData: FormData) {
  await assertLabAccess();
  const projectId = String(formData.get("projectId") || "");
  try {
    await consumeForProject(await getDb(), Object.fromEntries(formData));
    redirect(`/projects/${projectId}?notice=Parts+consumed+and+removed+from+stock`);
  } catch (error) {
    fail(`/projects/${projectId}`, error);
  }
}

export async function addImageAction(formData: FormData) {
  await assertLabAccess();
  const projectId = Number(formData.get("projectId"));
  try {
    await addProjectImage(await getDb(), projectId, String(formData.get("url") || ""), String(formData.get("caption") || ""));
    redirect(`/projects/${projectId}?notice=Image+added`);
  } catch (error) {
    fail(`/projects/${projectId}`, error);
  }
}

export async function removeImageAction(formData: FormData) {
  await assertLabAccess();
  const projectId = String(formData.get("projectId") || "");
  try {
    if (formData.get("confirm") !== "yes") throw new AppError("Confirm the checkbox before removing an image.");
    await removeProjectImage(await getDb(), Number(projectId), Number(formData.get("imageId")));
    redirect(`/projects/${projectId}?notice=Image+removed`);
  } catch (error) {
    fail(`/projects/${projectId}`, error);
  }
}
