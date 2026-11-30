import { Field, TextInput } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { loginAction } from "./actions";

export const dynamic = "force-dynamic";

export default function LoginPage({
  searchParams,
}: {
  searchParams: Record<string, string | string[] | undefined>;
}) {
  const error = searchParams.error === "1";
  const nextValue = typeof searchParams.next === "string" ? searchParams.next : "";
  return (
    <form action={loginAction} className="grid gap-4 border border-line bg-panel p-5">
      <div>
        <h1 className="text-lg font-semibold">Veltrium</h1>
        <p className="mt-1 text-sm text-muted">Enter the lab password to open the inventory.</p>
      </div>
      {error ? <p className="text-sm text-danger">That password is not right.</p> : null}
      <input type="hidden" name="next" value={nextValue} />
      <Field label="Password">
        <TextInput name="password" type="password" autoComplete="current-password" required />
      </Field>
      <SubmitButton>Open the lab</SubmitButton>
    </form>
  );
}
