import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, readSession } from "@/lib/server/session";

/** Only a shortcut for navigation. The Go services check the token on every API call. */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const signedIn = readSession(request.cookies.get(SESSION_COOKIE)?.value) !== null;
  const isAuthPage = pathname === "/login" || pathname === "/register";

  if (isAuthPage && signedIn) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  if (!isAuthPage && !signedIn) {
    const login = new URL("/login", request.url);
    login.searchParams.set("next", pathname + search);
    return NextResponse.redirect(login);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/login",
    "/register",
    "/dashboard/:path*",
    "/requests/:path*",
    "/matches/:path*",
    "/donations/:path*",
    "/hospitals/:path*",
  ],
};
