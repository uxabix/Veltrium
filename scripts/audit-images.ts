import { createDatabase } from "../src/db/client";
import { applyMigrations } from "../src/db/migrate";
import { components, packageImages, packageProfiles } from "../src/db/schema";
import { asc, eq } from "drizzle-orm";

async function main() {
  const db = await createDatabase();
  await applyMigrations(db);
  const compImgs = await db
    .select({ id: components.id, mpn: components.manufacturerPartNumber, imageUrl: components.imageUrl })
    .from(components);
  const withImg = compImgs.filter((r) => r.imageUrl?.trim());
  const pkgs = await db.select().from(packageImages).orderBy(asc(packageImages.id));
  const profiles = await db.select().from(packageProfiles);
  const profileName = new Map(profiles.map((p) => [p.id, `${p.kind}:${p.name}`]));
  const localPkg = pkgs.filter((p) => p.url.startsWith("/"));
  const httpPkg = pkgs.filter((p) => /^https?:/i.test(p.url));
  console.log({
    components: compImgs.length,
    componentImageUrls: withImg.length,
    packageImages: pkgs.length,
    packageLocal: localPkg.length,
    packageHttp: httpPkg.length,
  });
  if (withImg.length) {
    console.log("sample component images:", withImg.slice(0, 8));
  }
  console.log("sample package urls:", pkgs.slice(0, 5).map((p) => ({ pkg: profileName.get(p.packageProfileId), url: p.url })));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});