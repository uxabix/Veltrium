"use client";

import Link from "next/link";
import { useEffect } from "react";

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
    <div className="border border-danger/40 bg-panel p-5">
      <h1 className="text-lg font-semibold text-danger">Something went wrong</h1>
      <p className="mt-2 text-sm text-muted">
        {error.message || "An unexpected error occurred while loading this page."}
      </p>
      <div className="mt-4 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={reset}
          className="rounded bg-accent px-3 py-1.5 text-sm text-white"
        >
          Try again
        </button>
        <Link href="/" className="rounded border border-line bg-white px-3 py-1.5 text-sm text-ink">
          Return to the lab
        </Link>
      </div>
    </div>
  );
}
