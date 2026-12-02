"use client";

import Link from "next/link";
import { useFormState } from "react-dom";
import { SubmitButton } from "@/components/submit-button";
import type { BackupSlotInfo } from "@/db/lab-backup";
import { restoreBackupAction, type RestoreBackupState } from "@/app/settings/backup-actions";

const initial: RestoreBackupState = { ok: true, message: "" };

function formatWhen(iso: string | null): string {
  if (!iso || iso.startsWith("1970-01-01")) return "Empty";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString();
}

export function BackupSlots({ slots }: { slots: BackupSlotInfo[] }) {
  const [state, action] = useFormState(restoreBackupAction, initial);

  return (
    <section id="backups" className="border border-line bg-panel">
      <h2 className="border-b border-line px-4 py-3 text-sm font-semibold uppercase tracking-wide text-muted">Automatic backups</h2>
      <p className="border-b border-line px-4 py-3 text-sm text-muted">
        Three files in <code className="text-xs">lab-backups/</code> rotate on a timer and after edits. Nothing is restored
        automatically — download a slot or apply it here.
      </p>
      {state.message ? (
        <p className={`border-b border-line px-4 py-2 text-sm ${state.ok ? "text-foreground" : "text-danger"}`}>{state.message}</p>
      ) : null}
      <ul className="divide-y divide-line">
        {slots.map((slot) => (
          <li key={slot.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
            <div>
              <p className="text-sm font-medium">{slot.title}</p>
              <p className="text-xs text-muted">
                {slot.populated
                  ? `${slot.componentCount} components · ${formatWhen(slot.exportedAt)} · ${Math.round(slot.sizeBytes / 1024)} KB`
                  : "Empty slot — waiting for the first automatic backup."}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link
                href={`/export/backup/${slot.id}`}
                className="rounded border border-line px-3 py-1.5 text-sm"
                aria-disabled={!slot.populated}
              >
                Download
              </Link>
              <form
                action={action}
                onSubmit={(event) => {
                  if (
                    !window.confirm(
                      `Replace the entire lab with ${slot.title} (${slot.id}.json)? The current lab will be saved to the next rotating slot first.`,
                    )
                  ) {
                    event.preventDefault();
                  }
                }}
              >
                <input type="hidden" name="slot" value={slot.id} />
                <input type="hidden" name="confirm" value="yes" />
                <SubmitButton tone="quiet" disabled={!slot.populated}>
                  Replace lab from this slot
                </SubmitButton>
              </form>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}