export const COLUMN_RESIZE_HINT = "Drag to resize · Shift syncs all result tables";
export const PANE_RESIZE_HINT = "Drag to resize · Shift adjusts every pane split";

export function ResizeHandleHint({ text }: { text: string }) {
  return (
    <span className="pointer-events-none absolute bottom-full left-1/2 z-30 mb-1.5 hidden w-max max-w-[14rem] -translate-x-1/2 rounded-md border border-line bg-panel px-2 py-1 text-center text-[10px] leading-snug text-muted shadow-sm group-hover/handle:block">
      {text}
    </span>
  );
}