import { NextResponse } from "next/server";
import { BACKUP_SLOT_IDS, type BackupSlotId, readBackupSlotText } from "@/db/lab-backup";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: { params: { slot: string } }) {
  const { assertLabAccess } = await import("@/server/access");
  await assertLabAccess();
  if (!BACKUP_SLOT_IDS.includes(params.slot as BackupSlotId)) {
    return NextResponse.json({ error: "Unknown backup slot." }, { status: 404 });
  }
  const slot = params.slot as BackupSlotId;
  try {
    const body = readBackupSlotText(slot);
    return new NextResponse(body, {
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="veltrium-${slot}.json"`,
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Backup unavailable.";
    return NextResponse.json({ error: message }, { status: 404 });
  }
}