import { NextResponse, type NextRequest } from "next/server";
import { COOKIE_NAME, verifySession } from "./lib/token";

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname.startsWith("/api") || pathname.startsWith("/media")) {
    return NextResponse.next();
  }

  const token = request.cookies.get(COOKIE_NAME)?.value;
  let valid = false;
  if (token) {
    try {
      await verifySession(token);
      valid = true;
    } catch {
      valid = false;
    }
  }

  const isPublic = pathname === "/login" || pathname === "/register";
  if (!valid && !isPublic) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    const response = NextResponse.redirect(url);
    if (token) {
      response.cookies.delete(COOKIE_NAME);
    }
    return response;
  }
  if (valid && isPublic) {
    const url = request.nextUrl.clone();
    url.pathname = "/dashboard";
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
