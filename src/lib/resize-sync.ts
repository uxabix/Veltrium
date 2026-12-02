const COL_EVENT = "veltrium:column-widths";
const COL_RESET_EVENT = "veltrium:column-reset";
const PANE_EVENT = "veltrium:pane-flex";

export type ColumnSyncDetail = { tableId: string; widths: number[]; source: string };
export type PaneFlexSyncDetail = { path: string; flex: number[]; source: string };

export function emitColumnWidths(tableId: string, widths: number[], source: string) {
  window.dispatchEvent(
    new CustomEvent<ColumnSyncDetail>(COL_EVENT, { detail: { tableId, widths, source } }),
  );
}

export function emitColumnWidthReset(tableId: string) {
  window.dispatchEvent(new CustomEvent(COL_RESET_EVENT, { detail: { tableId } }));
}

export function subscribeColumnWidthReset(handler: (tableId: string) => void) {
  const listener = (event: Event) => {
    const detail = (event as CustomEvent<{ tableId: string }>).detail;
    if (!detail?.tableId) return;
    handler(detail.tableId);
  };
  window.addEventListener(COL_RESET_EVENT, listener);
  return () => window.removeEventListener(COL_RESET_EVENT, listener);
}

export function subscribeColumnWidths(handler: (detail: ColumnSyncDetail) => void) {
  const listener = (event: Event) => {
    const detail = (event as CustomEvent<ColumnSyncDetail>).detail;
    if (!detail?.tableId) return;
    handler(detail);
  };
  window.addEventListener(COL_EVENT, listener);
  return () => window.removeEventListener(COL_EVENT, listener);
}

export function emitPaneFlex(path: string, flex: number[], source: string) {
  window.dispatchEvent(new CustomEvent<PaneFlexSyncDetail>(PANE_EVENT, { detail: { path, flex, source } }));
}

export function subscribePaneFlex(handler: (detail: PaneFlexSyncDetail) => void) {
  const listener = (event: Event) => {
    const detail = (event as CustomEvent<PaneFlexSyncDetail>).detail;
    if (!detail?.path) return;
    handler(detail);
  };
  window.addEventListener(PANE_EVENT, listener);
  return () => window.removeEventListener(PANE_EVENT, listener);
}

export function newResizeSource() {
  return Math.random().toString(36).slice(2, 10);
}