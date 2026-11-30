import Link from "next/link";
import { buttonClass } from "@/components/styles";

export default function NotFound() {
  return (
    <div className="rounded-lg border border-line bg-panel p-5">
      <h1 className="text-xl font-semibold">Page not found</h1>
      <p className="mt-2 text-sm text-muted">That record or page does not exist.</p>
      <Link href="/" className={`${buttonClass.quiet} mt-4`}>Return to the lab</Link>
    </div>
  );
}
