"use server";

import { redirect } from "next/navigation";
import { getDb } from "@/db/client";
import { assertLabAccess } from "@/server/access";
import { failureMessage, isNextRedirect } from "@/server/action";
import {
  addBatteryPhoto,
  addInstrumentImage,
  createInstrument,
  deleteInstrument,
  recordBatteryTest,
  removeBatteryPhoto,
  removeInstrumentImage,
  saveBattery,
  saveBatteryModel,
  saveBatteryModelAttributes,
  setBaselineTest,
  updateInstrument,
  voidBatteryTest,
} from "@/server/batteries";
import { AppError } from "@/server/errors";
import { rememberChemistry } from "@/server/chemistries";
import { packageHintsFromForm, savePackageHints } from "@/server/packages";

function fail(path: string, error: unknown): never {
  if (isNextRedirect(error)) throw error;
  redirect(`${path}?error=${encodeURIComponent(failureMessage(error))}`);
}

export async function saveModelAction(formData: FormData) {
  await assertLabAccess();
  const idValue = String(formData.get("id") || "");
  try {
    const db = await getDb();
    const fields = Object.fromEntries(formData);
    const chemistry = await rememberChemistry(db, String(fields.chemistry || ""), String(fields.chemistryNotes || ""));
    if (chemistry) fields.chemistry = chemistry;
    const saved = await saveBatteryModel(db, idValue ? Number(idValue) : null, fields);
    if (saved?.formFactor) {
      await savePackageHints(await getDb(), saved.formFactor, "battery", packageHintsFromForm(formData));
    }
    redirect(`/batteries?view=models&notice=Battery+model+saved#model-${saved?.id ?? ""}`);
  } catch (error) {
    fail("/batteries", error);
  }
}

export async function saveCellAction(formData: FormData) {
  await assertLabAccess();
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
  await assertLabAccess();
  const batteryId = String(formData.get("batteryId") || "");
  try {
    const fields = Object.fromEntries(formData);
    await recordBatteryTest(await getDb(), {
      ...fields,
      instrumentIds: formData.getAll("instrumentId").map((value) => String(value)),
    });
    redirect(`/batteries/${batteryId}?notice=Test+recorded`);
  } catch (error) {
    fail(`/batteries/${batteryId}`, error);
  }
}

export async function createInstrumentAction(formData: FormData) {
  await assertLabAccess();
  const returnTo = String(formData.get("returnTo") || "/batteries");
  try {
    await createInstrument(
      await getDb(),
      String(formData.get("name") || ""),
      String(formData.get("notes") || ""),
      String(formData.get("imageUrl") || ""),
      String(formData.get("imageCaption") || ""),
    );
    redirect(`${returnTo}${returnTo.includes("?") ? "&" : "?"}notice=Instrument+saved`);
  } catch (error) {
    if (isNextRedirect(error)) throw error;
    redirect(`${returnTo}${returnTo.includes("?") ? "&" : "?"}error=${encodeURIComponent(failureMessage(error))}`);
  }
}

export async function addInstrumentImageAction(formData: FormData) {
  await assertLabAccess();
  const id = String(formData.get("id") || "");
  try {
    await addInstrumentImage(await getDb(), Number(id), String(formData.get("imageUrl") || ""), String(formData.get("imageCaption") || ""));
    redirect(`/instruments/${id}?notice=Image+saved`);
  } catch (error) {
    if (isNextRedirect(error)) throw error;
    redirect(`/instruments/${id}?error=${encodeURIComponent(failureMessage(error))}`);
  }
}

export async function removeInstrumentImageAction(formData: FormData) {
  await assertLabAccess();
  const id = String(formData.get("id") || "");
  try {
    if (formData.get("confirm") !== "yes") throw new AppError("Confirm the checkbox before removing an image.");
    await removeInstrumentImage(await getDb(), Number(formData.get("imageId")));
    redirect(`/instruments/${id}?notice=Image+removed`);
  } catch (error) {
    if (isNextRedirect(error)) throw error;
    redirect(`/instruments/${id}?error=${encodeURIComponent(failureMessage(error))}`);
  }
}

export async function updateInstrumentAction(formData: FormData) {
  await assertLabAccess();
  try {
    await updateInstrument(
      await getDb(),
      Number(formData.get("id")),
      String(formData.get("name") || ""),
      String(formData.get("notes") || ""),
    );
    redirect(`/instruments/${formData.get("id")}?notice=Instrument+saved`);
  } catch (error) {
    if (isNextRedirect(error)) throw error;
    redirect(`/instruments/${formData.get("id")}?edit=1&error=${encodeURIComponent(failureMessage(error))}`);
  }
}

export async function deleteInstrumentAction(formData: FormData) {
  await assertLabAccess();
  const id = String(formData.get("id") || "");
  try {
    if (formData.get("confirm") !== "yes") throw new AppError("Confirm the checkbox before deleting an instrument.");
    await deleteInstrument(await getDb(), Number(id));
    redirect("/instruments?notice=Instrument+deleted");
  } catch (error) {
    if (isNextRedirect(error)) throw error;
    redirect(`/instruments/${id}?edit=1&error=${encodeURIComponent(failureMessage(error))}`);
  }
}

export async function voidTestAction(formData: FormData) {
  await assertLabAccess();
  const batteryId = String(formData.get("batteryId") || "");
  try {
    await voidBatteryTest(await getDb(), Number(formData.get("testId")), String(formData.get("reason") || ""));
    redirect(`/batteries/${batteryId}?notice=Test+voided.+The+recorded+numbers+were+kept.`);
  } catch (error) {
    fail(`/batteries/${batteryId}`, error);
  }
}

export async function modelAttributesAction(formData: FormData) {
  await assertLabAccess();
  const id = Number(formData.get("id"));
  try {
    const entries = [...formData.entries()]
      .filter(([key]) => key.startsWith("attr_"))
      .map(([key, value]) => ({ definitionId: Number(key.slice(5)), value: String(value) }));
    await saveBatteryModelAttributes(await getDb(), id, Number(formData.get("version")), entries);
    redirect(`/batteries?view=models&notice=Model+specifications+saved#model-${id}`);
  } catch (error) {
    fail("/batteries", error);
  }
}

export async function addPhotoAction(formData: FormData) {
  await assertLabAccess();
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
  await assertLabAccess();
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
  await assertLabAccess();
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
