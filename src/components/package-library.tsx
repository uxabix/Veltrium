import { EmptyState, Field, Notice, PageHeader, TextArea, TextInput } from "@/components/ui";
import { Expandable } from "@/components/expandable";
import { SubmitButton } from "@/components/submit-button";
import { deletePackageAction, removePackageImageAction, savePackageAction } from "@/app/packages/actions";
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
  editId,
  profiles,
}: {
  kind: PackageKind;
  title: string;
  lede: string;
  returnTo: string;
  query: string;
  notice?: string;
  error?: string;
  editId?: string;
  profiles: PackageCard[];
}) {
  return (
    <div className="grid gap-5">
      <PageHeader title={title} lede={lede} />
      <Notice notice={notice} error={error} />
      <form action={returnTo.split("?")[0]} className="grid gap-3 border border-line bg-panel p-3 sm:grid-cols-[1fr_auto]">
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
                <Expandable
                  initiallyOpen={editId === String(profile.id)}
                  summary={
                    <span className="flex min-w-0 items-center gap-3">
                      {thumb ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={thumb.url} alt="" className="h-10 w-10 border border-line bg-white object-contain" />
                      ) : (
                        <span className="h-10 w-10 shrink-0 border border-dashed border-line" />
                      )}
                      <span className="min-w-0">
                        <span className="block font-medium">{profile.name}</span>
                        <span className="block truncate text-xs text-muted">{preview || "No size or comment yet"}</span>
                      </span>
                    </span>
                  }
                >
                    <form action={savePackageAction} className="grid gap-2">
                      <input type="hidden" name="id" value={profile.id} />
                      <input type="hidden" name="kind" value={kind} />
                      <input type="hidden" name="returnTo" value={returnTo} />
                      <Field label="Name"><TextInput name="name" defaultValue={profile.name} required /></Field>
                      <Field label="Dimensions"><TextInput name="dimensions" defaultValue={profile.dimensions} placeholder="2.0 × 1.25 mm" /></Field>
                      <Field label="Comment"><TextArea name="notes" defaultValue={profile.notes} rows={2} /></Field>
                      {profile.images.length > 0 ? (
                        <div className="flex flex-wrap gap-2">
                          {profile.images.map((image) => (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img key={image.id} src={image.url} alt={image.caption || profile.name} className="h-16 w-16 border border-line bg-white object-contain" />
                          ))}
                        </div>
                      ) : null}
                      <div className="grid gap-2 sm:grid-cols-2">
                        <Field label="Add image URL"><TextInput name="imageUrl" type="url" placeholder="https://" /></Field>
                        <Field label="Image caption"><TextInput name="imageCaption" placeholder="Top view" /></Field>
                      </div>
                      <SubmitButton tone="quiet">Save package</SubmitButton>
                    </form>
                    {profile.images.length > 0 ? (
                      <ul className="grid gap-1">
                        {profile.images.map((image) => (
                          <li key={image.id}>
                            <form action={removePackageImageAction} className="flex flex-wrap items-center gap-2 text-xs">
                              <input type="hidden" name="imageId" value={image.id} />
                              <input type="hidden" name="profileId" value={profile.id} />
                              <input type="hidden" name="kind" value={kind} />
                              <input type="hidden" name="returnTo" value={returnTo} />
                              <span className="truncate text-muted">{image.caption || image.url}</span>
                              <label className="flex items-center gap-1"><input type="checkbox" name="confirm" value="yes" /> Confirm</label>
                              <SubmitButton tone="danger">Remove image</SubmitButton>
                            </form>
                          </li>
                        ))}
                      </ul>
                    ) : null}
                    <form action={deletePackageAction} className="flex flex-wrap items-center gap-2 border-t border-line pt-3 text-sm">
                      <input type="hidden" name="id" value={profile.id} />
                      <input type="hidden" name="kind" value={kind} />
                      <input type="hidden" name="returnTo" value={returnTo} />
                      <label className="flex items-center gap-1"><input type="checkbox" name="confirm" value="yes" /> Confirm delete</label>
                      <SubmitButton tone="danger">Delete package</SubmitButton>
                      <span className="text-xs text-muted">Parts that already use this name keep it.</span>
                    </form>
                </Expandable>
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
