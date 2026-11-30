import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { isLocalHost, SESSION_COOKIE, sessionToken, tokensMatch } from "@/lib/session-mac";

function forward(request: NextRequest) {
  const headers = new Headers(request.headers);
  headers.set("x-veltrium-path", request.nextUrl.pathname);
  return NextResponse.next({ request: { headers } });
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname === "/login") return forward(request);

  const password = process.env.VELTRIUM_PASSWORD?.trim() ?? "";
  if (!password) {
    if (isLocalHost(request.headers.get("host"))) return forward(request);
    return new NextResponse("Veltrium is closed. Set VELTRIUM_PASSWORD before publishing.", { status: 403 });
  }

  const given = request.cookies.get(SESSION_COOKIE)?.value ?? "";
  if (await tokensMatch(given, await sessionToken(password))) return forward(request);

  const login = request.nextUrl.clone();
  login.pathname = "/login";
  login.search = "";
  if (pathname.startsWith("/") && pathname !== "/") login.searchParams.set("next", pathname);
  return NextResponse.redirect(login);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
