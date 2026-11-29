import { getDb } from "@/db/client";
import { DataTable, EmptyState, Field, Notice, PageHeader, SelectInput, TextInput, levelClass } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { searchComponents } from "@/server/catalog";
import { listLocations, listMovements, listPhysicalItems, listStock, locationPath } from "@/server/inventory";
import {
  createLocationAction,
  deleteLocationAction,
  minimumAction,
  movementAction,
  physicalItemAction,
  updateLocationAction,
} from "./actions";

export const dynamic = "force-dynamic";

export default async function InventoryPage({
  searchParams,
}: {
  searchParams: Record<string, string | string[] | undefined>;
}) {
  const db = await getDb();
  const [locations, stock, movements, items, components] = await Promise.all([
    listLocations(db),
    listStock(db),
    listMovements(db),
    listPhysicalItems(db),
    searchComponents(db, { q: "", categoryId: null, attributeId: null, value: "", includeArchived: false }),
  ]);
  const notice = typeof searchParams.notice === "string" ? searchParams.notice : undefined;
  const error = typeof searchParams.error === "string" ? searchParams.error : undefined;

  return (
    <div className="grid gap-6">
      <PageHeader
        title="Inventory"
        lede="Storage locations, quantity lots, and individually labeled items. Every quantity change is kept as a movement."
      />
      <Notice notice={notice} error={error} />

      <section>
        <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-muted">Locations</h2>
        {locations.length === 0 ? <EmptyState>No storage locations yet.</EmptyState> : (
          <DataTable>
            <thead className="bg-paper text-left text-xs uppercase tracking-wide text-muted">
              <tr>
                <th className="px-3 py-2">Path</th>
                <th className="px-3 py-2">Rename</th>
                <th className="px-3 py-2">Remove</th>
              </tr>
            </thead>
            <tbody>
              {locations.map((location) => (
                <tr key={location.id} className="border-t border-line align-top">
                  <td className="px-3 py-2">{locationPath(locations, location.id)}</td>
                  <td className="px-3 py-2">
                    <form action={updateLocationAction} className="flex flex-wrap gap-2">
                      <input type="hidden" name="id" value={location.id} />
                      <input type="hidden" name="version" value={location.version} />
                      <input type="hidden" name="parentId" value={location.parentId ?? ""} />
                      <TextInput name="name" defaultValue={location.name} className="max-w-[12rem]" />
                      <SubmitButton tone="quiet">Save</SubmitButton>
                    </form>
                  </td>
                  <td className="px-3 py-2">
                    <form action={deleteLocationAction} className="flex items-center gap-2">
                      <input type="hidden" name="id" value={location.id} />
                      <label className="flex items-center gap-1 text-xs"><input type="checkbox" name="confirm" value="yes" /> Confirm</label>
                      <SubmitButton tone="danger">Remove</SubmitButton>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </DataTable>
        )}
        <form action={createLocationAction} className="mt-3 grid gap-3 border border-line bg-panel p-4 md:grid-cols-4">
          <Field label="Name"><TextInput name="name" required /></Field>
          <Field label="Inside">
            <SelectInput name="parentId" defaultValue="">
              <option value="">Top level</option>
              {locations.map((location) => (
                <option key={location.id} value={location.id}>{locationPath(locations, location.id)}</option>
              ))}
            </SelectInput>
          </Field>
          <Field label="Description"><TextInput name="description" /></Field>
          <div className="flex items-end"><SubmitButton>Add location</SubmitButton></div>
        </form>
      </section>

      <section>
        <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-muted">On-hand stock</h2>
        {stock.length === 0 ? <EmptyState>No quantity lots yet. Receive parts with the form below.</EmptyState> : (
          <DataTable>
            <thead className="bg-paper text-left text-xs uppercase tracking-wide text-muted">
              <tr>
                <th className="px-3 py-2">Part</th>
                <th className="px-3 py-2">Location</th>
                <th className="px-3 py-2">Quantity</th>
                <th className="px-3 py-2">Minimum</th>
              </tr>
            </thead>
            <tbody>
              {stock.map((lot) => (
                <tr key={lot.id} className="border-t border-line">
                  <td className="px-3 py-2">
                    <div className="font-mono text-xs">{lot.manufacturerPartNumber || "—"}</div>
                    <div>{lot.componentName}</div>
                  </td>
                  <td className="px-3 py-2">{lot.locationPath}</td>
                  <td className={`px-3 py-2 font-mono ${levelClass(lot.stockLevel)}`}>
                    {lot.quantity}
                    <div className="text-xs uppercase">{lot.stockLevel === "ok" ? "In stock" : lot.stockLevel === "low" ? "Low" : "Out"}</div>
                  </td>
                  <td className="px-3 py-2">
                    <form action={minimumAction} className="flex gap-2">
                      <input type="hidden" name="lotId" value={lot.id} />
                      <input type="hidden" name="version" value={lot.version} />
                      <TextInput name="minimumQuantity" defaultValue={lot.minimumQuantity} className="max-w-[6rem] font-mono" />
                      <SubmitButton tone="quiet">Save</SubmitButton>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </DataTable>
        )}
      </section>

      <form action={movementAction} className="grid gap-3 border border-line bg-panel p-4 md:grid-cols-3">
        <h2 className="md:col-span-3 text-sm font-semibold uppercase tracking-wide text-muted">Record a movement</h2>
        <Field label="Kind">
          <SelectInput name="kind" defaultValue="receive">
            <option value="receive">Receive</option>
            <option value="consume">Consume</option>
            <option value="move">Move</option>
            <option value="adjust">Adjust by a signed amount</option>
          </SelectInput>
        </Field>
        <Field label="Component">
          <SelectInput name="componentId" required defaultValue="">
            <option value="" disabled>Choose a part</option>
            {components.map((component) => (
              <option key={component.id} value={component.id}>
                {component.manufacturerPartNumber || component.name}
              </option>
            ))}
          </SelectInput>
        </Field>
        <Field label="Quantity">
          <TextInput name="quantity" required inputMode="decimal" placeholder="10 or -2 for an adjustment" className="font-mono" />
        </Field>
        <Field label="From location">
          <SelectInput name="fromLocationId" defaultValue="">
            <option value="">None</option>
            {locations.map((location) => (
              <option key={location.id} value={location.id}>{locationPath(locations, location.id)}</option>
            ))}
          </SelectInput>
        </Field>
        <Field label="To location">
          <SelectInput name="toLocationId" defaultValue="">
            <option value="">None</option>
            {locations.map((location) => (
              <option key={location.id} value={location.id}>{locationPath(locations, location.id)}</option>
            ))}
          </SelectInput>
        </Field>
        <Field label="Note"><TextInput name="note" /></Field>
        <p className="md:col-span-3 text-xs text-muted">
          Receive and adjust use the destination. Consume uses the source. A move needs both. Adjustments may be negative, and the resulting quantity cannot go below zero.
        </p>
        <SubmitButton>Record movement</SubmitButton>
      </form>

      <section>
        <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-muted">Recent movements</h2>
        {movements.length === 0 ? <EmptyState>No movements recorded.</EmptyState> : (
          <DataTable>
            <thead className="bg-paper text-left text-xs uppercase tracking-wide text-muted">
              <tr>
                <th className="px-3 py-2">When</th>
                <th className="px-3 py-2">Kind</th>
                <th className="px-3 py-2">Part</th>
                <th className="px-3 py-2">Quantity</th>
                <th className="px-3 py-2">Note</th>
              </tr>
            </thead>
            <tbody>
              {movements.map((movement) => (
                <tr key={movement.id} className="border-t border-line">
                  <td className="px-3 py-2 font-mono text-xs">{movement.createdAt.toISOString().replace("T", " ").slice(0, 16)}</td>
                  <td className="px-3 py-2 capitalize">{movement.kind}</td>
                  <td className="px-3 py-2 font-mono text-xs">{movement.manufacturerPartNumber || movement.componentName}</td>
                  <td className="px-3 py-2 font-mono">{movement.quantity}</td>
                  <td className="px-3 py-2">{movement.note || "—"}</td>
                </tr>
              ))}
            </tbody>
          </DataTable>
        )}
      </section>

      <section>
        <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-muted">Individual items</h2>
        {items.length === 0 ? <EmptyState>No individually labeled items yet. Batteries are tracked in the battery lab.</EmptyState> : (
          <ul className="mb-3 divide-y divide-line border border-line bg-panel">
            {items.map((item) => (
              <li key={item.id} className="px-3 py-2 text-sm">
                <span className="font-medium">{item.label}</span>
                <span className="text-muted"> · {item.serialNumber || "no serial"} · {item.locationName || "no location"} · {item.lifecycle}</span>
              </li>
            ))}
          </ul>
        )}
        <form action={physicalItemAction} className="grid gap-3 border border-line bg-panel p-4 md:grid-cols-2">
          <Field label="Label"><TextInput name="label" required /></Field>
          <Field label="Serial number"><TextInput name="serialNumber" /></Field>
          <Field label="Component model">
            <SelectInput name="componentId" defaultValue="">
              <option value="">None</option>
              {components.map((component) => (
                <option key={component.id} value={component.id}>{component.name}</option>
              ))}
            </SelectInput>
          </Field>
          <Field label="Location">
            <SelectInput name="locationId" defaultValue="">
              <option value="">None</option>
              {locations.map((location) => (
                <option key={location.id} value={location.id}>{locationPath(locations, location.id)}</option>
              ))}
            </SelectInput>
          </Field>
          <Field label="Notes"><TextInput name="notes" /></Field>
          <input type="hidden" name="lifecycle" value="active" />
          <div className="flex items-end"><SubmitButton>Add item</SubmitButton></div>
        </form>
      </section>
    </div>
  );
}
