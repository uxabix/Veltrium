"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE, sessionToken, tokensMatch } from "@/lib/session-mac";
import { labPassword } from "@/server/access";

function nextPath(value: string) {
  if (value.startsWith("/") && !value.startsWith("//") && !value.includes("://") && !value.startsWith("/login")) return value;
  return "/";
}

export async function loginAction(formData: FormData) {
  const password = labPassword();
  const given = String(formData.get("password") || "");
  const next = nextPath(String(formData.get("next") || "/"));
  const expected = password ? await sessionToken(password) : "";
  const attempt = await sessionToken(given);
  if (!password || !tokensMatch(expected, attempt)) {
    redirect(`/login?error=1&next=${encodeURIComponent(next === "/" ? "" : next)}`);
  }
  cookies().set(SESSION_COOKIE, await sessionToken(password), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  redirect(next);
}

export async function logoutAction() {
  cookies().set(SESSION_COOKIE, "", { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 0 });
  redirect("/login");
}
