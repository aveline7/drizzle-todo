import { NextResponse } from "next/server";

export function proxy(request) {
  const { pathname } = request.nextUrl;
  const sessionToken = request.cookies.get("qalb_session")?.value;
  const authPage = pathname === "/login" || pathname === "/register";

  if (!sessionToken && !authPage) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (sessionToken && authPage) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/",
    "/tasks/:path*",
    "/prayers/:path*",
    "/quran/:path*",
    "/dhikr/:path*",
    "/fasting/:path*",
    "/deeds/:path*",
    "/learn/:path*",
    "/webinars/:path*",
    "/journal/:path*",
    "/notifications/:path*",
    "/settings/:path*",
    "/admin/:path*",
    "/login",
    "/register",
  ],
};
