import type { ReactNode } from "react";
import { HideColumnButton } from "@/components/hide-column-button";

export function TableColumnHeader({
  label,
  hideHref,
  children,
}: {
  label: string;
  hideHref?: string | null;
  children: ReactNode;
}) {
  return (
    <div className="group/col flex min-w-0 items-start gap-1 pr-3" data-col-label={label}>
      <span className="min-w-0 flex-1 overflow-hidden text-ellipsis whitespace-nowrap">{children}</span>
      {hideHref ? <HideColumnButton href={hideHref} label={label} /> : null}
    </div>
  );
}