"use server";

import { redirect } from "next/navigation";
import { getDb } from "@/db/client";
import { assertLabAccess } from "@/server/access";
import { failureMessage, isNextRedirect } from "@/server/action";
import { AppError } from "@/server/errors";
import { deletePackageProfile, removePackageImage, savePackageProfile, type PackageKind } from "@/server/packages";

function withParams(path: string, params: Record<string, string | undefined>) {
  const url = new URL(path || "/packages", "http://parts.local");
  for (const [key, value] of Object.entries(params)) {
    if (value) url.searchParams.set(key, value);
    else url.searchParams.delete(key);
  }
  return `${url.pathname}${url.search}`;
}

function back(returnTo: string, error: unknown, editId?: string): never {
  if (isNextRedirect(error)) throw error;
  redirect(withParams(returnTo, { error: failureMessage(error), notice: undefined, edit: editId || undefined }));
}

export async function savePackageAction(formData: FormData) {
  await assertLabAccess();
  const kindValue = String(formData.get("kind") || "");
  const kind: PackageKind = kindValue === "battery" ? "battery" : "component";
  const returnTo = String(formData.get("returnTo") || (kind === "battery" ? "/battery-packages" : "/packages"));
  const idValue = String(formData.get("id") || "");
  try {
    await savePackageProfile(await getDb(), {
      id: idValue ? Number(idValue) : null,
      kind,
      name: String(formData.get("name") || ""),
      dimensions: String(formData.get("dimensions") || ""),
      notes: String(formData.get("notes") || ""),
      imageUrl: String(formData.get("imageUrl") || ""),
      imageCaption: String(formData.get("imageCaption") || ""),
    });
    redirect(withParams(returnTo, { notice: "Package saved", error: undefined, edit: undefined }));
  } catch (error) {
    back(returnTo, error, idValue || undefined);
  }
}

export async function deletePackageAction(formData: FormData) {
  await assertLabAccess();
  const kindValue = String(formData.get("kind") || "");
  const kind: PackageKind = kindValue === "battery" ? "battery" : "component";
  const returnTo = String(formData.get("returnTo") || (kind === "battery" ? "/battery-packages" : "/packages"));
  const idValue = String(formData.get("id") || "");
  try {
    if (formData.get("confirm") !== "yes") throw new AppError("Confirm the checkbox before deleting a package.");
    await deletePackageProfile(await getDb(), Number(idValue), kind);
    redirect(withParams(returnTo, { notice: "Package deleted", error: undefined, edit: undefined }));
  } catch (error) {
    back(returnTo, error, idValue || undefined);
  }
}

export async function removePackageImageAction(formData: FormData) {
  await assertLabAccess();
  const kindValue = String(formData.get("kind") || "");
  const kind: PackageKind = kindValue === "battery" ? "battery" : "component";
  const returnTo = String(formData.get("returnTo") || "/packages");
  try {
    if (formData.get("confirm") !== "yes") {
      throw new AppError("Confirm the checkbox before removing an image.");
    }
    await removePackageImage(await getDb(), Number(formData.get("imageId")), kind);
    redirect(withParams(returnTo, { notice: "Image removed", error: undefined, edit: String(formData.get("profileId") || "") || undefined }));
  } catch (error) {
    back(returnTo, error, String(formData.get("profileId") || "") || undefined);
  }
}
