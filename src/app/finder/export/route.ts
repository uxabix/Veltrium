import { NextResponse } from "next/server";
import { getDb } from "@/db/client";
import { parseFinderRequest } from "@/lib/finder-request";
import { buildFinderExport, finderToCsv, finderToJson, finderToPdf } from "@/server/finder-export";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { assertLabAccess } = await import("@/server/access");
  await assertLabAccess();
  const url = new URL(request.url);
  const searchParams: Record<string, string | string[]> = {};
  url.searchParams.forEach((value, key) => {
    const current = searchParams[key];
    if (current === undefined) searchParams[key] = value;
    else if (Array.isArray(current)) current.push(value);
    else searchParams[key] = [current, value];
  });
  const format = url.searchParams.get("format");
  const includeConditions = url.searchParams.get("scope") === "conditions";
  if (format !== "csv" && format !== "json" && format !== "pdf") {
    return NextResponse.json({ error: "Choose csv, json, or pdf." }, { status: 400 });
  }
  const table = await buildFinderExport(await getDb(), parseFinderRequest(searchParams), includeConditions);
  const filename = `veltrium-finder.${format}`;
  if (format === "csv") {
    return new NextResponse(finderToCsv(table), {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  }
  if (format === "json") {
    return new NextResponse(finderToJson(table), {
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  }
  return new NextResponse(new Uint8Array(finderToPdf(table)), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
