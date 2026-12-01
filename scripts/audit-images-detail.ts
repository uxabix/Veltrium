import { createDatabase } from "../src/db/client";
import { applyMigrations } from "../src/db/migrate";
import { packageImages, packageProfiles } from "../src/db/schema";
import { eq } from "drizzle-orm";

async function main() {
  const db = await createDatabase();
  await applyMigrations(db);
  const profiles = await db.select().from(packageProfiles).where(eq(packageProfiles.kind, "component"));
  const imgs = await db.select().from(packageImages);
  const byProfile = new Map<number, typeof imgs>();
  for (const img of imgs) {
    const list = byProfile.get(img.packageProfileId) ?? [];
    list.push(img);
    byProfile.set(img.packageProfileId, list);
  }
  const missing = profiles.filter((p) => !byProfile.has(p.id));
  console.log("component package profiles:", profiles.length);
  console.log("profiles without any image:", missing.length);
  console.log("no image:", missing.map((p) => p.name).slice(0, 40).join(", "));
}

main().catch(console.error);