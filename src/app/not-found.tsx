import Link from "next/link";

export default function NotFound() {
  return (
    <div>
      <h1 className="text-xl font-semibold">Page not found</h1>
      <p className="mt-2 text-sm text-muted">That record or page does not exist.</p>
      <Link href="/" className="mt-4 inline-block text-sm text-accent underline">Return to the lab</Link>
    </div>
  );
}
