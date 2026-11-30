import Link from "next/link";
import { EmptyState, Field, Notice, PageHeader, TextArea, TextInput } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { savePackageAction } from "@/app/packages/actions";
import type { PackageKind } from "@/server/packages";

type PackageCard = {
  id: number;
  name: string;
  dimensions: string;
  notes: string;
  images: { id: number; url: string; caption: string }[];
};

export function PackageLibrary({
  kind,
  title,
  lede,
  returnTo,
  query,
  notice,
  error,
  profiles,
}: {
  kind: PackageKind;
  title: string;
  lede: string;
  returnTo: string;
  query: string;
  notice?: string;
  error?: string;
  profiles: PackageCard[];
}) {
  const base = kind === "battery" ? "/battery-packages" : "/packages";
  return (
    <div className="grid gap-5">
      <PageHeader title={title} lede={lede} />
      <Notice notice={notice} error={error} />
      <form action={base} className="grid gap-3 border border-line bg-panel p-3 sm:grid-cols-[1fr_auto]">
        <Field label="Search">
          <TextInput name="q" defaultValue={query} placeholder="Name or size" />
        </Field>
        <div className="flex items-end">
          <button type="submit" className="rounded bg-accent px-3 py-1.5 text-sm text-white">Filter</button>
        </div>
      </form>
      {profiles.length === 0 ? <EmptyState>No packages match this filter.</EmptyState> : (
        <ul className="grid gap-2">
          {profiles.map((profile) => {
            const preview = [profile.dimensions, profile.notes].filter(Boolean).join(" · ");
            const thumb = profile.images[0];
            return (
              <li key={profile.id} className="border border-line bg-panel">
                <Link href={`${base}/${profile.id}`} className="flex items-center gap-3 px-3 py-2 hover:bg-paper">
                  {thumb ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={thumb.url} alt="" className="h-10 w-10 border border-line bg-white object-contain" />
                  ) : (
                    <span className="h-10 w-10 shrink-0 border border-dashed border-line" />
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium">{profile.name}</span>
                    <span className="block truncate text-xs text-muted">{preview || "No size or comment yet"}</span>
                  </span>
                  <span className="text-xs text-muted">View</span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
      <form action={savePackageAction} className="grid gap-3 border border-line bg-panel p-4">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">Add a package</h2>
        <input type="hidden" name="kind" value={kind} />
        <input type="hidden" name="returnTo" value={returnTo} />
        <div className="grid gap-3 md:grid-cols-2">
          <Field label="Name"><TextInput name="name" required placeholder={kind === "battery" ? "18650" : "SOT-23"} /></Field>
          <Field label="Dimensions"><TextInput name="dimensions" placeholder="18.3 mm × 65.0 mm" /></Field>
          <Field label="Comment"><TextArea name="notes" rows={2} /></Field>
          <Field label="Image URL"><TextInput name="imageUrl" type="url" placeholder="https://" /></Field>
          <Field label="Image caption"><TextInput name="imageCaption" /></Field>
        </div>
        <SubmitButton>Add package</SubmitButton>
      </form>
    </div>
  );
}
