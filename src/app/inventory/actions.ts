"use server";

import { redirect } from "next/navigation";
import { getDb } from "@/db/client";
import { assertLabAccess } from "@/server/access";
import { failureMessage, isNextRedirect } from "@/server/action";
import { AppError } from "@/server/errors";
import {
  applyStockMovement,
  createLocation,
  deleteLocation,
  savePhysicalItem,
  setMinimumQuantity,
  updateLocation,
} from "@/server/inventory";

function safeReturn(value: string, fallback: string) {
  if (value.startsWith("/") && !value.startsWith("//") && !value.includes("://")) return value;
  return fallback;
}

function inventoryTarget(formData: FormData, notice?: string, error?: string) {
  const explicit = String(formData.get("returnTo") || "");
  const base = safeReturn(explicit, "/inventory");
  const [path, existing] = base.split("?");
  const params = new URLSearchParams(existing || "");
  const tab = String(formData.get("tab") || "");
  if (tab && tab !== "stock") params.set("tab", tab);
  if (notice) params.set("notice", notice);
  if (error) params.set("error", error);
  const query = params.toString();
  return query ? `${path}?${query}` : path || "/inventory";
}

function fail(formData: FormData, error: unknown): never {
  if (isNextRedirect(error)) throw error;
  redirect(inventoryTarget(formData, undefined, failureMessage(error)));
}

export async function createLocationAction(formData: FormData) {
  await assertLabAccess();
  try {
    await createLocation(await getDb(), Object.fromEntries(formData));
    redirect(inventoryTarget(formData, "Location saved"));
  } catch (error) {
    fail(formData, error);
  }
}

export async function updateLocationAction(formData: FormData) {
  await assertLabAccess();
  try {
    await updateLocation(await getDb(), Number(formData.get("id")), Object.fromEntries(formData));
    redirect(inventoryTarget(formData, "Location saved"));
  } catch (error) {
    fail(formData, error);
  }
}

export async function deleteLocationAction(formData: FormData) {
  await assertLabAccess();
  try {
    if (formData.get("confirm") !== "yes") {
      throw new AppError("Confirm the checkbox before removing a location.");
    }
    await deleteLocation(await getDb(), Number(formData.get("id")));
    redirect(inventoryTarget(formData, "Location removed"));
  } catch (error) {
    fail(formData, error);
  }
}

export async function movementAction(formData: FormData) {
  await assertLabAccess();
  try {
    await applyStockMovement(await getDb(), Object.fromEntries(formData));
    redirect(inventoryTarget(formData, "Stock movement recorded"));
  } catch (error) {
    fail(formData, error);
  }
}

export async function minimumAction(formData: FormData) {
  await assertLabAccess();
  try {
    await setMinimumQuantity(
      await getDb(),
      Number(formData.get("lotId")),
      Number(formData.get("version")),
      String(formData.get("minimumQuantity") || "0"),
    );
    redirect(inventoryTarget(formData, "Minimum quantity saved"));
  } catch (error) {
    fail(formData, error);
  }
}

export async function physicalItemAction(formData: FormData) {
  await assertLabAccess();
  try {
    const idValue = String(formData.get("id") || "");
    await savePhysicalItem(await getDb(), idValue ? Number(idValue) : null, Object.fromEntries(formData));
    redirect(inventoryTarget(formData, "Item saved"));
  } catch (error) {
    fail(formData, error);
  }
}
