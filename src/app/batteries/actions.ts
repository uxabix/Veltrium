"use server";

import { redirect } from "next/navigation";
import { getDb } from "@/db/client";
import { failureMessage, isNextRedirect } from "@/server/action";
import {
  addBatteryPhoto,
  recordBatteryTest,
  removeBatteryPhoto,
  saveBattery,
  saveBatteryModel,
  saveBatteryModelAttributes,
  setBaselineTest,
  voidBatteryTest,
} from "@/server/batteries";
import { AppError } from "@/server/errors";

function fail(path: string, error: unknown): never {
  if (isNextRedirect(error)) throw error;
  redirect(`${path}?error=${encodeURIComponent(failureMessage(error))}`);
}

export async function saveModelAction(formData: FormData) {
  const idValue = String(formData.get("id") || "");
  try {
    const saved = await saveBatteryModel(await getDb(), idValue ? Number(idValue) : null, Object.fromEntries(formData));
    redirect(`/batteries?notice=Battery+model+saved#model-${saved?.id ?? ""}`);
  } catch (error) {
    fail("/batteries", error);
  }
}

export async function saveCellAction(formData: FormData) {
  const idValue = String(formData.get("id") || "");
  try {
    const db = await getDb();
    const saved = await saveBattery(db, idValue ? Number(idValue) : null, Object.fromEntries(formData));
    if (!saved) throw new Error("The cell could not be saved.");
    redirect(`/batteries/${saved.id}?notice=Cell+saved`);
  } catch (error) {
    fail(idValue ? `/batteries/${idValue}` : "/batteries", error);
  }
}

export async function recordTestAction(formData: FormData) {
  const batteryId = String(formData.get("batteryId") || "");
  try {
    await recordBatteryTest(await getDb(), Object.fromEntries(formData));
    redirect(`/batteries/${batteryId}?notice=Test+recorded`);
  } catch (error) {
    fail(`/batteries/${batteryId}`, error);
  }
}

export async function voidTestAction(formData: FormData) {
  const batteryId = String(formData.get("batteryId") || "");
  try {
    await voidBatteryTest(await getDb(), Number(formData.get("testId")), String(formData.get("reason") || ""));
    redirect(`/batteries/${batteryId}?notice=Test+voided.+The+recorded+numbers+were+kept.`);
  } catch (error) {
    fail(`/batteries/${batteryId}`, error);
  }
}

export async function modelAttributesAction(formData: FormData) {
  const id = Number(formData.get("id"));
  try {
    const entries = [...formData.entries()]
      .filter(([key]) => key.startsWith("attr_"))
      .map(([key, value]) => ({ definitionId: Number(key.slice(5)), value: String(value) }));
    await saveBatteryModelAttributes(await getDb(), id, Number(formData.get("version")), entries);
    redirect(`/batteries?notice=Model+specifications+saved#model-${id}`);
  } catch (error) {
    fail("/batteries", error);
  }
}

export async function addPhotoAction(formData: FormData) {
  const batteryId = String(formData.get("batteryId") || "");
  try {
    await addBatteryPhoto(
      await getDb(),
      Number(batteryId),
      String(formData.get("url") || ""),
      String(formData.get("caption") || ""),
    );
    redirect(`/batteries/${batteryId}?notice=Photo+added`);
  } catch (error) {
    fail(`/batteries/${batteryId}`, error);
  }
}

export async function removePhotoAction(formData: FormData) {
  const batteryId = String(formData.get("batteryId") || "");
  try {
    if (formData.get("confirm") !== "yes") throw new AppError("Confirm the checkbox before removing a photo.");
    await removeBatteryPhoto(await getDb(), Number(batteryId), Number(formData.get("photoId")));
    redirect(`/batteries/${batteryId}?notice=Photo+removed`);
  } catch (error) {
    fail(`/batteries/${batteryId}`, error);
  }
}

export async function setBaselineAction(formData: FormData) {
  const batteryId = Number(formData.get("batteryId"));
  const rawTestId = String(formData.get("baselineTestId") || "").trim();
  const testId = rawTestId ? Number(rawTestId) : null;
  try {
    await setBaselineTest(await getDb(), batteryId, testId);
    redirect(`/batteries/${batteryId}?notice=Baseline+test+updated`);
  } catch (error) {
    fail(`/batteries/${batteryId}`, error);
  }
}
