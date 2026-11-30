import { NextResponse } from "next/server";
import { getDb } from "@/db/client";
import {
  batteriesToCsv,
  buildSnapshot,
  componentsToCsv,
  projectsToCsv,
  snapshotToJson,
  stockToCsv,
  testsToCsv,
} from "@/server/transfer";

export const dynamic = "force-dynamic";

const kinds = ["snapshot", "components", "stock", "batteries", "tests", "projects"] as const;

export async function GET(_request: Request, { params }: { params: { kind: string } }) {
  const { assertLabAccess } = await import("@/server/access");
  await assertLabAccess();
  if (!kinds.includes(params.kind as (typeof kinds)[number])) {
    return NextResponse.json({ error: "Unknown export." }, { status: 404 });
  }
  const db = await getDb();
  const kind = params.kind as (typeof kinds)[number];
  const body =
    kind === "snapshot"
      ? snapshotToJson(await buildSnapshot(db))
      : kind === "components"
        ? await componentsToCsv(db)
        : kind === "stock"
          ? await stockToCsv(db)
          : kind === "batteries"
            ? await batteriesToCsv(db)
            : kind === "tests"
              ? await testsToCsv(db)
              : await projectsToCsv(db);
  const extension = kind === "snapshot" ? "json" : "csv";
  return new NextResponse(body, {
    headers: {
      "Content-Type": kind === "snapshot" ? "application/json; charset=utf-8" : "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="veltrium-${kind}.${extension}"`,
    },
  });
}
