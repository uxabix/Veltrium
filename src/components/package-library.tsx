import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { ActionPanel } from "@/components/overlays";
import { Thumb } from "@/components/thumb";
import { EmptyState, Field, Notice, PageHeader, Pager, TextArea, TextInput } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { savePackageAction } from "@/app/packages/actions";
import { withFrom } from "@/lib/paging";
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
  page,
  totalPages,
  pageHref,
}: {
  kind: PackageKind;
  title: string;
  lede: string;
  returnTo: string;
  query: string;
  notice?: string;
  error?: string;
  profiles: PackageCard[];
  page: number;
  totalPages: number;
  pageHref: (page: number) => string;
}) {
  const base = kind === "battery" ? "/battery-packages" : "/packages";
  return (
    <div className="grid gap-5">
      <PageHeader
        title={title}
        lede={lede}
        crumbs={[{ href: "/", label: "Laboratory" }, { label: title }]}
        actions={
          <ActionPanel label="Add package" title="Add a package">
            <form action={savePackageAction} className="grid gap-3">
              <input type="hidden" name="kind" value={kind} />
              <input type="hidden" name="returnTo" value={returnTo} />
              <Field label="Name" required><TextInput name="name" required placeholder={kind === "battery" ? "18650" : "SOT-23"} /></Field>
              <Field label="Dimensions"><TextInput name="dimensions" placeholder="18.3 mm × 65.0 mm" /></Field>
              <Field label="Comment"><TextArea name="notes" rows={2} /></Field>
              <Field label="Image URL"><TextInput name="imageUrl" type="url" placeholder="https://" /></Field>
              <Field label="Image caption"><TextInput name="imageCaption" /></Field>
              <SubmitButton>Add package</SubmitButton>
            </form>
          </ActionPanel>
        }
      />
      <Notice notice={notice} error={error} />
      <form action={base} className="grid gap-3 border border-line bg-panel p-3 sm:grid-cols-[1fr_auto]">
        <Field label="Search">
          <TextInput name="q" defaultValue={query} placeholder="Name or size" />
        </Field>
        <div className="flex items-end">
          <button type="submit" className="rounded bg-accent px-3 py-1.5 text-sm text-on">Filter</button>
        </div>
      </form>
      {profiles.length === 0 ? <EmptyState>No packages match this filter.</EmptyState> : (
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {profiles.map((profile) => {
            const preview = [profile.dimensions, profile.notes].filter(Boolean).join(" · ");
            const thumb = profile.images[0];
            return (
              <li key={profile.id} className="overflow-hidden rounded-lg border border-line bg-panel">
                <Link href={withFrom(`${base}/${profile.id}`, pageHref(page))} className="flex gap-3 p-3 hover:bg-paper">
                  <Thumb src={thumb?.url} alt="" className="h-16 w-16" />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-2">
                      <span className="block font-medium">{profile.name}</span>
                      <ChevronRight className="h-4 w-4 text-muted" />
                    </span>
                    <span className="mt-1 block text-xs text-muted">{preview || "No size or comment yet"}</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
      <Pager page={page} totalPages={totalPages} href={pageHref} />
    </div>
  );
}
