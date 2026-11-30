"use client";

import Link from "next/link";
import { useEffect } from "react";
import { buttonClass } from "@/components/styles";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="rounded-lg border border-danger bg-panel p-5">
      <h1 className="text-lg font-semibold text-danger">Something went wrong</h1>
      <p className="mt-2 text-sm text-muted">The page could not be loaded. The details were written to the server log.</p>
      <div className="mt-4 flex flex-wrap gap-3">
        <button type="button" onClick={reset} className={buttonClass.primary}>Try again</button>
        <Link href="/" className={buttonClass.quiet}>Return to the lab</Link>
      </div>
    </div>
  );
}
