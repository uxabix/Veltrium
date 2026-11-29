import type { ReactNode } from "react";
import { specTone } from "@/lib/spec-color";

export function ParameterField({
  unit,
  label,
  children,
}: {
  unit?: string | null;
  label: string;
  children: ReactNode;
}) {
  return <div className={`rounded-sm px-2 py-1 ${specTone({ unit, label }).field}`}>{children}</div>;
}
