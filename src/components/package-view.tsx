import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { CopyableUrl } from "@/components/copyable-url";
import { ConfirmButton } from "@/components/overlays";
import { Expandable } from "@/components/expandable";
import { Field, Notice, PageHeader, Pager, TextArea, TextInput } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { deletePackageAction, removePackageImageAction, savePackageAction } from "@/app/packages/actions";
import { withFrom } from "@/lib/paging";
import type { PackageKind } from "@/server/packages";

type Image = { id: number; url: string; caption: string };
type Part = { id: number; name: string; manufacturer: string; manufacturerPartNumber: string; category: string | null };
type Model = { id: number; manufacturer: string; model: string; chemistry: string; nominalVoltageV: string | null; nominalCapacityMah: string | null };
type Cell = { id: number; code: string; model: string };

type ListPager = {
  page: number;
  totalPages: number;
  href: (page: number) => string;
  param?: string;
  total: number;
};

export function PackageView({
  kind,
  listHref,
  notice,
  error,
  editing,
  profile,
  parts,
  partsPager,
  models,
  modelsPager,
  cells,
  cellsPager,
}: {
  kind: PackageKind;
  listHref: string;
  notice?: string;
  error?: string;
  editing: boolean;
  profile: { id: number; name: string; dimensions: string; notes: string; images: Image[] };
  parts: Part[];
  partsPager: ListPager;
  models: Model[];
  modelsPager: ListPager;
  cells: Cell[];
  cellsPager: ListPager;
}) {
  const base = kind === "battery" ? `/battery-packages/${profile.id}` : `/packages/${profile.id}`;
  const self = listHref.includes("?") ? `${base}?from=${encodeURIComponent(listHref)}` : base;
  const editor = (
    <Expandable initiallyOpen={editing} closedLabel="Edit" openLabel="Close editor" summary={<span className="text-sm font-medium">Edit this package</span>}>
      <form action={savePackageAction} className="grid gap-2">
        <input type="hidden" name="id" value={profile.id} />
        <input type="hidden" name="kind" value={kind} />
        <input type="hidden" name="returnTo" value={self} />
        <Field label="Name"><TextInput name="name" defaultValue={profile.name} required /></Field>
        <Field label="Dimensions"><TextInput name="dimensions" defaultValue={profile.dimensions} /></Field>
        <Field label="Comment"><TextArea name="notes" defaultValue={profile.notes} rows={3} /></Field>
        <div className="grid gap-2 sm:grid-cols-2">
          <Field label="Add image URL"><TextInput name="imageUrl" type="url" placeholder="https://" /></Field>
          <Field label="Image caption"><TextInput name="imageCaption" /></Field>
        </div>
        <SubmitButton tone="quiet">Save package</SubmitButton>
      </form>
      {profile.images.length > 0 ? (
        <ul className="grid gap-1">
          {profile.images.map((image) => (
            <li key={image.id} className="min-w-0">
              <div className="flex items-center gap-2 text-xs">
                <CopyableUrl value={image.url} className="min-w-0 flex-1 text-muted">
                  {image.caption || image.url}
                </CopyableUrl>
                <div className="shrink-0">
                  <ConfirmButton action={removePackageImageAction} title="Remove image" body="The picture URL is removed from this package." confirmLabel="Remove image" hidden={{ imageId: image.id, profileId: profile.id, kind, returnTo: self }} tone="quiet">
                    Remove image
                  </ConfirmButton>
                </div>
              </div>
            </li>
          ))}
        </ul>
      ) : null}
      <ConfirmButton action={deletePackageAction} title={`Delete ${profile.name}`} body="Models and parts keep the package name as text." confirmLabel="Delete package" hidden={{ id: profile.id, kind, returnTo: listHref }}>
        Delete package
      </ConfirmButton>
    </Expandable>
  );

  return (
    <div className="grid max-w-4xl gap-5">
      <PageHeader
        title={profile.name}
        lede={kind === "battery" ? "Cell format" : "Component package"}
        crumbs={[{ href: listHref, label: kind === "battery" ? "Cell formats" : "Packages" }, { label: profile.name }]}
      />
      <Notice notice={notice} error={error} />
      <section className="grid gap-4 border border-line bg-panel p-4 md:grid-cols-[16rem_1fr]">
        {profile.images.length > 0 ? (
          <div className="grid gap-2">
            {profile.images.map((image) => (
              <figure key={image.id}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={image.url} alt={image.caption || profile.name} className="h-56 w-full border border-line bg-well object-contain p-2" />
                {image.caption ? <figcaption className="mt-1 text-xs text-muted">{image.caption}</figcaption> : null}
              </figure>
            ))}
          </div>
        ) : (
          <div className="flex h-56 items-center justify-center border border-dashed border-line text-sm text-muted">No picture yet</div>
        )}
        <dl className="grid content-start gap-3 text-sm">
          <div>
            <dt className="text-xs uppercase tracking-wide text-muted">Dimensions</dt>
            <dd>{profile.dimensions || "Not recorded"}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-wide text-muted">Comment</dt>
            <dd className="whitespace-pre-wrap">{profile.notes || "No comment"}</dd>
          </div>
        </dl>
      </section>
      {editor}
      {kind === "component" ? (
        <section>
          <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-muted">
            Parts in this package
            {partsPager.total > 0 ? <span className="ml-2 font-normal normal-case tracking-normal text-muted">({partsPager.total})</span> : null}
          </h2>
          {parts.length === 0 ? <p className="text-sm text-muted">No catalog parts use this name yet.</p> : (
            <>
              <ul className="divide-y divide-line border border-line bg-panel">
                {parts.map((part) => (
                  <li key={part.id}>
                    <Link href={withFrom(`/catalog/${part.id}`, self)} className="flex items-center justify-between gap-3 px-3 py-2 hover:bg-paper">
                      <span>
                        <span className="block font-medium">{part.name}</span>
                        <span className="text-xs text-muted">{[part.manufacturer, part.manufacturerPartNumber, part.category].filter(Boolean).join(" · ")}</span>
                      </span>
                      <ChevronRight className="h-4 w-4 text-muted" />
                    </Link>
                  </li>
                ))}
              </ul>
              <Pager page={partsPager.page} totalPages={partsPager.totalPages} href={partsPager.href} param={partsPager.param} />
            </>
          )}
        </section>
      ) : (
        <section className="grid gap-4">
          <div>
            <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-muted">
              Models
              {modelsPager.total > 0 ? <span className="ml-2 font-normal normal-case tracking-normal text-muted">({modelsPager.total})</span> : null}
            </h2>
            {models.length === 0 ? <p className="text-sm text-muted">No battery models use this format yet.</p> : (
              <>
                <ul className="divide-y divide-line border border-line bg-panel">
                  {models.map((model) => (
                    <li key={model.id}>
                      <Link href={`/batteries#model-${model.id}`} className="grid gap-0.5 px-3 py-2 hover:bg-paper">
                        <span className="font-medium">{[model.manufacturer, model.model].filter(Boolean).join(" ")}</span>
                        <span className="text-xs text-muted">{[model.chemistry, model.nominalVoltageV ? `${model.nominalVoltageV} V` : "", model.nominalCapacityMah ? `${model.nominalCapacityMah} mAh` : ""].filter(Boolean).join(" · ")}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
                <Pager page={modelsPager.page} totalPages={modelsPager.totalPages} href={modelsPager.href} param={modelsPager.param} />
              </>
            )}
          </div>
          <div>
            <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-muted">
              Cells
              {cellsPager.total > 0 ? <span className="ml-2 font-normal normal-case tracking-normal text-muted">({cellsPager.total})</span> : null}
            </h2>
            {cells.length === 0 ? <p className="text-sm text-muted">No tracked cells use this format.</p> : (
              <>
                <ul className="divide-y divide-line border border-line bg-panel">
                  {cells.map((cell) => (
                    <li key={cell.id}>
                      <Link href={withFrom(`/batteries/${cell.id}`, self)} className="flex items-baseline justify-between gap-3 px-3 py-2 hover:bg-paper">
                        <span className="font-mono text-sm">{cell.code}</span>
                        <span className="text-xs text-muted">{cell.model}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
                <Pager page={cellsPager.page} totalPages={cellsPager.totalPages} href={cellsPager.href} param={cellsPager.param} />
              </>
            )}
          </div>
        </section>
      )}
    </div>
  );
}