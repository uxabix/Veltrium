import Link from "next/link";
import { getDb } from "@/db/client";
import { ActionPanel } from "@/components/overlays";
import { Thumb } from "@/components/thumb";
import { EmptyState, Field, Notice, PageHeader, Pager, TextInput } from "@/components/ui";
import { readPage, slicePage, withFrom } from "@/lib/paging";
import { SubmitButton } from "@/components/submit-button";
import { listInstrumentsDetailed } from "@/server/batteries";
import { createInstrumentAction } from "../batteries/actions";

export const dynamic = "force-dynamic";

export default async function InstrumentsPage({
  searchParams,
}: {
  searchParams: Record<string, string | string[] | undefined>;
}) {
  const read = (key: string) => {
    const value = searchParams[key];
    return Array.isArray(value) ? value[0] : value;
  };
  const query = (read("q") ?? "").trim().toLowerCase();
  const instruments = (await listInstrumentsDetailed(await getDb())).filter((instrument) => {
    if (!query) return true;
    return `${instrument.name} ${instrument.notes}`.toLowerCase().includes(query);
  });
  const paged = slicePage(instruments, readPage(searchParams.page));
  const pageHref = (target: number) => {
    const params = new URLSearchParams();
    if (query) params.set("q", read("q") ?? "");
    if (target > 1) params.set("page", String(target));
    const text = params.toString();
    return `/instruments${text ? `?${text}` : ""}`;
  };

  return (
    <div className="grid gap-5">
      <PageHeader
        title="Instruments"
        lede="Meters and loads that can be selected on a battery test."
        crumbs={[{ href: "/batteries", label: "Cells" }, { label: "Instruments" }]}
        actions={
          <ActionPanel label="Add instrument" title="Add an instrument">
            <form action={createInstrumentAction} className="grid gap-3">
              <input type="hidden" name="returnTo" value="/instruments" />
              <Field label="Name" required><TextInput name="name" required placeholder="YR1035+" /></Field>
              <Field label="Notes"><TextInput name="notes" placeholder="4-wire milliohm meter" /></Field>
              <Field label="Image URL"><TextInput name="imageUrl" type="url" placeholder="https://" /></Field>
              <Field label="Image caption"><TextInput name="imageCaption" placeholder="Front panel" /></Field>
              <SubmitButton>Add instrument</SubmitButton>
            </form>
          </ActionPanel>
        }
      />
      <Notice notice={read("notice")} error={read("error")} />
      <form action="/instruments" className="grid gap-3 border border-line bg-panel p-3 sm:grid-cols-[1fr_auto]">
        <Field label="Search">
          <TextInput name="q" defaultValue={read("q") ?? ""} placeholder="YR1035, load, meter" />
        </Field>
        <div className="flex items-end">
          <button type="submit" className="rounded bg-accent px-3 py-1.5 text-sm text-on">Filter</button>
        </div>
      </form>
      {instruments.length === 0 ? (
        <EmptyState>No instruments match this filter.</EmptyState>
      ) : (
        <ul className="grid gap-2">
          {paged.rows.map((instrument) => (
            <li key={instrument.id} className="border border-line bg-panel">
              <Link href={withFrom(`/instruments/${instrument.id}`, pageHref(paged.page))} className="flex items-center gap-3 px-3 py-2 hover:bg-paper">
                <Thumb src={instrument.images[0]?.url} alt="" />
                <span className="min-w-0 flex-1">
                  <span className="block font-medium">{instrument.name}</span>
                  <span className="block truncate text-xs text-muted">{instrument.notes || "No notes"}</span>
                </span>
                <span className="font-mono text-xs text-muted">{instrument.testCount} tests</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <Pager page={paged.page} totalPages={paged.totalPages} href={pageHref} />
    </div>
  );
}
