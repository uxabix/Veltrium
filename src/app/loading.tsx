export default function Loading() {
  return (
    <div className="grid gap-3" aria-busy="true" aria-label="Loading">
      <div className="h-8 w-48 animate-pulse rounded-md bg-line" />
      <div className="h-4 w-80 animate-pulse rounded bg-line/80" />
      <div className="h-24 animate-pulse rounded-lg bg-line/70" />
      <div className="h-64 animate-pulse rounded-lg bg-line/50" />
    </div>
  );
}
