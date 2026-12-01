/**
 * Restore package library image URLs from a Veltrium v2 snapshot (merge by package name+kind).
 * Does not replace the rest of the lab.
 */
import { readFileSync } from "fs";
import { and, eq } from "drizzle-orm";
import { createDatabase } from "../src/db/client";
import { packageImages, packageProfiles } from "../src/db/schema";
import { parseSnapshot } from "../src/server/snapshot";

async function main() {
  const snapshotPath =
    process.argv[2] ?? "C:\\Users\\kiril\\Downloads\\veltrium-snapshot (1).json";
  const snapshot = parseSnapshot(readFileSync(snapshotPath, "utf8"));
  const db = await createDatabase();

  let restoredProfiles = 0;
  let imageRows = 0;
  const missing: string[] = [];

  for (const profile of snapshot.packageProfiles) {
    if (!profile.images?.length) continue;
    const [row] = await db
      .select()
      .from(packageProfiles)
      .where(and(eq(packageProfiles.name, profile.name), eq(packageProfiles.kind, profile.kind)));
    if (!row) {
      missing.push(`${profile.kind}:${profile.name}`);
      continue;
    }
    await db.delete(packageImages).where(eq(packageImages.packageProfileId, row.id));
    await db.insert(packageImages).values(
      profile.images.map((image) => ({
        packageProfileId: row.id,
        url: image.url,
        caption: image.caption ?? "",
        createdAt: image.createdAt ? new Date(image.createdAt) : new Date(),
      })),
    );
    restoredProfiles++;
    imageRows += profile.images.length;
  }

  console.log({
    snapshot: snapshotPath,
    exportedAt: snapshot.exportedAt,
    restoredProfiles,
    imageRows,
    missingProfiles: missing.length,
    missing: missing.slice(0, 15),
  });
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});