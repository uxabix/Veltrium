"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { CircleAlert, CircleCheck, X } from "lucide-react";
import { buttonClass } from "@/components/styles";

export function Flash() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const notice = params.get("notice");
  const error = params.get("error");
  const message = error || notice;

  function dismiss() {
    const next = new URLSearchParams(params.toString());
    next.delete("notice");
    next.delete("error");
    const query = next.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  }

  useEffect(() => {
    if (!message) return;
    const timer = window.setTimeout(dismiss, 5000);
    return () => window.clearTimeout(timer);
    // dismiss identity changes with the URL; the timer should restart when the message changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [message]);

  if (!message) return null;
  return (
    <div className={`fixed bottom-4 right-4 z-50 flex max-w-sm items-start gap-2 rounded-lg border bg-panel px-3 py-2 text-sm shadow-sm ${error ? "border-danger text-danger" : "border-ok text-ok"}`}>
      {error ? <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" /> : <CircleCheck className="mt-0.5 h-4 w-4 shrink-0" />}
      <p className="text-ink">{message}</p>
      <button type="button" aria-label="Dismiss" className={buttonClass.ghost} onClick={dismiss}>
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
