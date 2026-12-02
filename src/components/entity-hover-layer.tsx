"use client";

import Link from "next/link";
import { X } from "lucide-react";
import { useEffect, useId, useRef, useState, type RefObject } from "react";
import { createPortal } from "react-dom";
import { entityPreviewAction } from "@/app/entity-preview/actions";
import { specTone } from "@/lib/spec-color";
import type { EntityPreview } from "@/server/entity-preview";

type Anchor = { kind: string; id: string; rect: DOMRect };

function shouldIgnoreTarget(target: HTMLElement) {
  if (target.closest("input, textarea, select, label")) return true;
  if (target.closest("button")) return true;
  return false;
}

function resolveHoverTarget(target: HTMLElement, root: HTMLElement): { kind: string; id: string; el: HTMLElement } | null {
  const cell = target.closest<HTMLElement>("[data-entity-part-cell]");
  if (!cell || !root.contains(cell)) return null;

  const idFromCell = cell.dataset.entityId;
  const kindFromCell = cell.dataset.entityKind;
  const row = cell.closest("tr");
  const box = row?.querySelector<HTMLInputElement>('input[name="ids"]');
  const id = idFromCell ?? box?.value;
  if (!id) return null;
  const kind = kindFromCell ?? box?.dataset.compareKind ?? "part";
  return { kind, id, el: cell };
}

function placePanel(rect: DOMRect, panelWidth = 288, panelHeight = 320) {
  const margin = 10;
  let left = rect.right + margin;
  let top = rect.top;
  if (left + panelWidth > window.innerWidth - margin) {
    left = Math.max(margin, rect.left - panelWidth - margin);
  }
  if (left < margin) left = margin;
  if (top + panelHeight > window.innerHeight - margin) {
    top = Math.max(margin, window.innerHeight - panelHeight - margin);
  }
  return { left, top };
}

function PreviewCloseButton({ onClose }: { onClose: () => void }) {
  return (
    <button
      type="button"
      className="-m-0.5 shrink-0 rounded p-0.5 text-muted hover:bg-paper hover:text-ink"
      aria-label="Close preview"
      onClick={(event) => {
        event.preventDefault();
        event.stopPropagation();
        onClose();
      }}
    >
      <X className="h-3.5 w-3.5" />
    </button>
  );
}

function PreviewBody({
  data,
  loading,
  tooltipId,
  onClose,
}: {
  data: EntityPreview | null;
  loading: boolean;
  tooltipId: string;
  onClose: () => void;
}) {
  const heading =
    loading && !data ? "Preview" : data?.kindLabel ?? "Preview";

  return (
    <>
      <div className="mb-2 flex items-center justify-between gap-2">
        <span id={tooltipId} className="min-w-0 text-[10px] font-semibold uppercase tracking-wide text-muted">
          {heading}
        </span>
        <PreviewCloseButton onClose={onClose} />
      </div>
      {loading && !data ? <p className="text-xs text-muted">Loading…</p> : null}
      {!loading && !data ? <p className="text-xs text-muted">No details found.</p> : null}
      {data ? (
        <>
      {data.imageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={data.imageUrl}
          alt=""
          className="mb-2 h-28 w-full border border-line bg-well object-contain p-1"
        />
      ) : (
        <span className="mb-2 flex h-28 items-center justify-center border border-dashed border-line text-muted">No image</span>
      )}
      <span className="block font-medium text-ink">{data.title}</span>
      {data.subtitle ? <span className="mt-0.5 block text-muted">{data.subtitle}</span> : null}
      <dl className="mt-2 grid gap-1">
        {data.lines.map((line) => (
          <div key={`${line.label}-${line.value}`} className="grid grid-cols-[5.5rem_1fr] gap-2">
            <dt className="text-muted">{line.label}</dt>
            <dd className="min-w-0 text-ink">{line.value}</dd>
          </div>
        ))}
      </dl>
      {data.specs?.length ? (
        <div className="mt-2 flex flex-wrap gap-1">
          {data.specs.map((text) => (
            <span key={text} className={`rounded px-1.5 py-0.5 font-mono text-[10px] ${specTone({ code: "", label: text, unit: null }).chip}`}>
              {text}
            </span>
          ))}
        </div>
      ) : null}
      {data.note ? <p className="mt-2 line-clamp-3 whitespace-pre-wrap text-muted">{data.note}</p> : null}
      <Link href={data.href} className="mt-2 block text-[10px] text-accent hover:underline">
        Open full page
      </Link>
        </>
      ) : null}
    </>
  );
}

export function EntityHoverLayer({ rootRef }: { rootRef: RefObject<HTMLElement | null> }) {
  const tooltipId = useId();
  const [mounted, setMounted] = useState(false);
  const [anchor, setAnchor] = useState<Anchor | null>(null);
  const [preview, setPreview] = useState<EntityPreview | null>(null);
  const [loading, setLoading] = useState(false);
  const cacheRef = useRef(new Map<string, EntityPreview>());
  const requestRef = useRef(0);
  const showTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const anchorKeyRef = useRef<string | null>(null);
  const hideRef = useRef<() => void>(() => {});

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const host = root;

    function clearHideTimer() {
      if (hideTimerRef.current) {
        clearTimeout(hideTimerRef.current);
        hideTimerRef.current = null;
      }
    }

    function clearShowTimer() {
      if (showTimerRef.current) {
        clearTimeout(showTimerRef.current);
        showTimerRef.current = null;
      }
    }

    function hide() {
      clearShowTimer();
      clearHideTimer();
      anchorKeyRef.current = null;
      setAnchor(null);
      setPreview(null);
      setLoading(false);
    }

    function scheduleHide() {
      clearHideTimer();
      hideTimerRef.current = setTimeout(hide, 140);
    }

    function onPointerOver(event: PointerEvent) {
      const target = event.target as HTMLElement;
      if (!host.contains(target)) return;
      if (shouldIgnoreTarget(target)) return;
      const resolved = resolveHoverTarget(target, host);
      if (!resolved) return;
      const key = `${resolved.kind}:${resolved.id}`;
      if (anchorKeyRef.current === key) return;
      clearShowTimer();
      clearHideTimer();
      showTimerRef.current = setTimeout(() => {
        const rect = resolved.el.getBoundingClientRect();
        anchorKeyRef.current = key;
        setAnchor({ kind: resolved.kind, id: resolved.id, rect });
        const cached = cacheRef.current.get(key);
        if (cached) {
          setPreview(cached);
          setLoading(false);
          return;
        }
        const id = ++requestRef.current;
        setPreview(null);
        setLoading(true);
        void entityPreviewAction(resolved.kind, resolved.id)
          .then((next) => {
            if (id !== requestRef.current || anchorKeyRef.current !== key) return;
            if (next) cacheRef.current.set(key, next);
            setPreview(next);
            setLoading(false);
          })
          .catch(() => {
            if (id !== requestRef.current || anchorKeyRef.current !== key) return;
            setPreview(null);
            setLoading(false);
          });
      }, 220);
    }

    function onPointerOut(event: PointerEvent) {
      const related = event.relatedTarget as Node | null;
      const panel = document.getElementById("entity-hover-preview-panel");
      if (related && panel?.contains(related)) return;
      const target = event.target as HTMLElement;
      const resolved = resolveHoverTarget(target, host);
      if (!resolved) return;
      const key = `${resolved.kind}:${resolved.id}`;
      if (anchorKeyRef.current !== key) return;
      scheduleHide();
    }

    hideRef.current = hide;

    host.addEventListener("pointerover", onPointerOver);
    host.addEventListener("pointerout", onPointerOut);
    return () => {
      host.removeEventListener("pointerover", onPointerOver);
      host.removeEventListener("pointerout", onPointerOut);
      clearShowTimer();
      clearHideTimer();
      hideRef.current = () => {};
    };
  }, [rootRef]);

  if (!mounted || !anchor) return null;

  const position = placePanel(anchor.rect);

  return createPortal(
    <div
      id="entity-hover-preview-panel"
      role="tooltip"
      className="pointer-events-auto fixed z-[60] w-72 rounded-md border border-line bg-panel p-3 text-left text-xs font-normal normal-case shadow-md"
      style={{ left: position.left, top: position.top }}
      onPointerEnter={() => {
        if (hideTimerRef.current) {
          clearTimeout(hideTimerRef.current);
          hideTimerRef.current = null;
        }
      }}
      onPointerLeave={() => hideRef.current()}
    >
      <PreviewBody
        data={preview}
        loading={loading}
        tooltipId={tooltipId}
        onClose={() => hideRef.current()}
      />
    </div>,
    document.body,
  );
}