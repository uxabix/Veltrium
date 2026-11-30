import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { isLocalHost, SESSION_COOKIE, sessionToken, tokensMatch } from "@/lib/session-mac";

export function labPassword() {
  return process.env.VELTRIUM_PASSWORD?.trim() ?? "";
}

export async function hasLabAccess() {
  const password = labPassword();
  const host = headers().get("host");
  if (!password) return isLocalHost(host);
  const given = cookies().get(SESSION_COOKIE)?.value ?? "";
  return tokensMatch(given, await sessionToken(password));
}

/** Rejects anonymous reads and writes. Scripts outside a request, such as the migration CLI, are left alone. */
export async function assertLabAccess() {
  try {
    headers();
  } catch {
    return;
  }
  if (!(await hasLabAccess())) redirect("/login");
}
