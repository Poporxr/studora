import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

const isProtectedRoute = createRouteMatcher(["/student(.*)", "/admin(.*)"]);
const isOnboardingRoute = createRouteMatcher(["/student/onboarding(.*)"]);

const ALLOWED_PUBLIC_PATHS = new Set([
  "/",
  "/about",
  "/guest/courses",
  "/contact",
  "/cookies",
  "/faqs",
  "/pricing",
  "/privacy",
  "/terms",
  "/tools",
  "/waitlist",
  "/api/waitlist",
  "/ops/access",
  "/sso-callback",
  "/billing/mobile-callback",
  "/billing/callback",
  "/api/auth/complete-onboarding",
  "/api/auth/student-metadata",
]);

const WAITLIST_BLOCKED_AUTH_PATHS = new Set(["/login", "/signup"]);

function isStaticAsset(pathname: string) {
  return /\.[a-zA-Z0-9]+$/.test(pathname);
}

function isExemptFromWaitlist(pathname: string): boolean {
  if (ALLOWED_PUBLIC_PATHS.has(pathname) || isStaticAsset(pathname)) {
    return true;
  }

  return (
    pathname.startsWith("/admin") ||
    pathname.startsWith("/ops/access") ||
    pathname.startsWith("/billing") ||
    pathname.startsWith("/sso-callback") ||
    pathname.startsWith("/api/mobile") ||
    pathname.startsWith("/api/qstash") ||
    pathname.startsWith("/api/webhooks") ||
    pathname.startsWith("/api/cron") ||
    pathname.startsWith("/api/internal") ||
    pathname.startsWith("/api/moderation") ||
    pathname.startsWith("/api/admin")
  );
}

export default clerkMiddleware(async (auth, request) => {
  const { pathname } = request.nextUrl;
  const waitlistEnabled = process.env.NEXT_PUBLIC_WAITLIST_ENABLED === "true";

  if (waitlistEnabled && WAITLIST_BLOCKED_AUTH_PATHS.has(pathname)) {
    return NextResponse.redirect(new URL("/waitlist", request.url));
  }

  if (waitlistEnabled && !isExemptFromWaitlist(pathname)) {
    return NextResponse.redirect(new URL("/waitlist", request.url));
  }

  if (pathname === "/" || pathname === "/guest" || pathname.startsWith("/guest/")) {
    const { userId } = await auth();
    if (userId) return NextResponse.redirect(new URL("/student/home", request.url));
  }

  if (isProtectedRoute(request)) {
    const { isAuthenticated, redirectToSignIn, sessionStatus, userId } = await auth();

    if (!isAuthenticated && sessionStatus === "pending") {
      if (!isOnboardingRoute(request)) {
        return NextResponse.redirect(new URL("/student/onboarding", request.url));
      }

      return NextResponse.next();
    }

    if (!isAuthenticated) {
      if (waitlistEnabled) {
        return NextResponse.redirect(new URL("/waitlist", request.url));
      }
      return redirectToSignIn();
    }

    if (!userId) {
      if (waitlistEnabled) {
        return NextResponse.redirect(new URL("/waitlist", request.url));
      }
      return redirectToSignIn();
    }
  }
});

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};
