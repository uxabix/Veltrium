"use client";

import type { RefObject } from "react";
import { useFormStatus } from "react-dom";
import { Download, Loader2, X } from "lucide-react";
import { SubmitButton } from "@/components/submit-button";
import { buttonClass } from "@/components/styles";

export function ImportConfirmDialog({
  snapshot,
  backupError,
  savingCopy,
  payloadEmpty,
  statusError,
  statusSuccess,
  onCancel,
  applyRef,
  onDownloadThenReplace,
  onDismissResult,
}: {
  snapshot: boolean;
  backupError: string;
  savingCopy: boolean;
  payloadEmpty: boolean;
  statusError: string | null;
  statusSuccess?: string | null;
  onCancel: () => void;
  applyRef: RefObject<HTMLButtonElement | null>;
  onDownloadThenReplace: () => void;
  onDismissResult?: () => void;
}) {
  const { pending } = useFormStatus();
  const busy = pending || savingCopy;
  const finished = Boolean(statusSuccess || statusError);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div
        role="dialog"
        aria-label={snapshot ? "Replace the lab" : "Apply this import"}
        aria-busy={pending}
        className="grid w-full max-w-3xl gap-3 rounded-lg border border-line bg-panel p-5"
      >
        <div className="flex items-start justify-between gap-3">
          <h2 className="text-lg font-semibold">{snapshot ? "This replaces the whole lab" : "Apply this import"}</h2>
          <button type="button" aria-label="Close" className={buttonClass.ghost} disabled={busy} onClick={onCancel}>
            <X className="h-4 w-4" />
          </button>
        </div>
        <p className="text-sm text-muted">
          {snapshot
            ? "Every current record is deleted and replaced by this file, including parts, stock, packages, image links, tests, and projects. Save a snapshot of the current lab first unless you already have a copy you trust. After apply, this app also re-applies curated bilingual text and attributes from the project (older snapshot files may not include that work)."
            : "CSV import adds or updates the rows in this file. The rest of the lab stays as it is."}
        </p>
        {payloadEmpty ? (
          <p className="text-sm text-danger">Choose a JSON or CSV file first. The editor is empty.</p>
        ) : null}
        {pending ? (
          <p className="flex items-center gap-2 rounded-md border border-line bg-well px-3 py-2 text-sm">
            <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
            {snapshot ? "Replacing the lab… Large snapshots can take up to a minute." : "Applying import…"}
          </p>
        ) : null}
        {statusSuccess ? (
          <p className="rounded-md border border-ok/40 bg-ok/10 px-3 py-2 text-sm text-ok">{statusSuccess}</p>
        ) : null}
        {statusError ? (
          <p className="rounded-md border border-danger/40 bg-danger/10 px-3 py-2 text-sm text-danger">{statusError}</p>
        ) : null}
        <input type="hidden" name="confirm" value="yes" />
        {backupError ? <p className="text-sm text-danger">{backupError}</p> : null}
        <div className="flex flex-nowrap items-center justify-end gap-2">
          {finished && onDismissResult ? (
            <button type="button" className={`${buttonClass.primary} whitespace-nowrap`} onClick={onDismissResult}>
              Done
            </button>
          ) : (
            <>
          <button type="button" className={`${buttonClass.quiet} whitespace-nowrap`} disabled={busy} onClick={onCancel}>
            Cancel
          </button>
          {snapshot ? (
            <>
              <SubmitButton name="intent" value="apply" tone="danger" disabled={payloadEmpty}>
                Replace without a backup
              </SubmitButton>
              <button
                type="button"
                className={`${buttonClass.primary} whitespace-nowrap`}
                disabled={busy || payloadEmpty}
                onClick={onDownloadThenReplace}
              >
                <Download className="h-4 w-4" />
                {savingCopy ? "Saving current snapshot…" : "Save current snapshot, then replace"}
              </button>
              <button ref={applyRef} type="submit" name="intent" value="apply" className="hidden" aria-hidden tabIndex={-1}>
                Replace
              </button>
            </>
          ) : (
            <SubmitButton name="intent" value="apply" disabled={payloadEmpty}>
              Apply import
            </SubmitButton>
          )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}