import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { clerkMiddleware } from '@clerk/nextjs/server';

export default clerkMiddleware();

const ALLOWED_PUBLIC_PATHS = new Set([
  "/",
  "/about",
  "/contact",
  "/cookies",
  "/faqs",
  "/login",
  "/privacy",
  "/signup",
  "/terms",
  "/tools",
  "/waitlist",
]);

function isStaticAsset(pathname: string) {
  return /\.[a-zA-Z0-9]+$/.test(pathname);
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const waitlistEnabled = process.env.NEXT_PUBLIC_WAITLIST_ENABLED === "true";

  if (!waitlistEnabled) {
    return NextResponse.next();
  }

  if (ALLOWED_PUBLIC_PATHS.has(pathname) || isStaticAsset(pathname)) {
    return NextResponse.next();
  }

  return NextResponse.redirect(new URL("/waitlist", request.url));
}

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt).*)",
  ],
};
