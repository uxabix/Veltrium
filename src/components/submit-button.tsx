"use client";

import { Check, Loader2, Plus, Search, Trash2 } from "lucide-react";
import { useFormStatus } from "react-dom";
import { buttonClass } from "@/components/styles";

export function SubmitButton({
  children,
  tone = "primary",
  name,
  value,
  onClick,
  disabled = false,
}: {
  children: string;
  tone?: "primary" | "danger" | "quiet";
  name?: string;
  value?: string;
  onClick?: () => void;
  disabled?: boolean;
}) {
  const { pending } = useFormStatus();
  const Icon = tone === "danger"
    ? Trash2
    : /^save/i.test(children)
      ? Check
      : /^(add|create|record)/i.test(children)
        ? Plus
        : /(search|filter|locate)/i.test(children)
          ? Search
          : null;
  return (
    <button
      type="submit"
      name={name}
      value={value}
      disabled={pending || disabled}
      onClick={onClick}
      className={buttonClass[tone]}
    >
      {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : Icon ? <Icon className="h-4 w-4" /> : null}
      {pending ? "Working…" : children}
    </button>
  );
}
