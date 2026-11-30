export const controlClass =
  "w-full rounded-md border border-line bg-panel px-2.5 py-1.5 text-sm text-ink placeholder:text-muted";

export const buttonClass = {
  primary:
    "inline-flex items-center justify-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-medium text-white hover:opacity-90 disabled:opacity-60",
  quiet:
    "inline-flex items-center justify-center gap-1.5 rounded-md border border-line bg-panel px-3 py-1.5 text-sm text-ink hover:bg-paper disabled:opacity-60",
  danger:
    "inline-flex items-center justify-center gap-1.5 rounded-md border border-danger px-3 py-1.5 text-sm text-danger hover:bg-red-50 disabled:opacity-60 dark:hover:bg-red-950/40",
  ghost:
    "inline-flex items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-sm text-muted hover:bg-paper hover:text-ink",
};
