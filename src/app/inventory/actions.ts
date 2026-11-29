"use server";

import { redirect } from "next/navigation";
import { getDb } from "@/db/client";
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

function fail(error: unknown): never {
  if (isNextRedirect(error)) throw error;
  redirect(`/inventory?error=${encodeURIComponent(failureMessage(error))}`);
}

export async function createLocationAction(formData: FormData) {
  try {
    await createLocation(await getDb(), Object.fromEntries(formData));
    redirect("/inventory?notice=Location+saved");
  } catch (error) {
    fail(error);
  }
}

export async function updateLocationAction(formData: FormData) {
  try {
    await updateLocation(await getDb(), Number(formData.get("id")), Object.fromEntries(formData));
    redirect("/inventory?notice=Location+saved");
  } catch (error) {
    fail(error);
  }
}

export async function deleteLocationAction(formData: FormData) {
  try {
    if (formData.get("confirm") !== "yes") {
      throw new AppError("Confirm the checkbox before removing a location.");
    }
    await deleteLocation(await getDb(), Number(formData.get("id")));
    redirect("/inventory?notice=Location+removed");
  } catch (error) {
    fail(error);
  }
}

export async function movementAction(formData: FormData) {
  try {
    await applyStockMovement(await getDb(), Object.fromEntries(formData));
    redirect("/inventory?notice=Stock+movement+recorded");
  } catch (error) {
    fail(error);
  }
}

export async function minimumAction(formData: FormData) {
  try {
    await setMinimumQuantity(
      await getDb(),
      Number(formData.get("lotId")),
      Number(formData.get("version")),
      String(formData.get("minimumQuantity") || "0"),
    );
    redirect("/inventory?notice=Minimum+quantity+saved");
  } catch (error) {
    fail(error);
  }
}

export async function physicalItemAction(formData: FormData) {
  try {
    const idValue = String(formData.get("id") || "");
    await savePhysicalItem(await getDb(), idValue ? Number(idValue) : null, Object.fromEntries(formData));
    redirect("/inventory?notice=Item+saved");
  } catch (error) {
    fail(error);
  }
}
