import { clerkClient, clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

const isProtectedRoute = createRouteMatcher(["/student(.*)", "/admin(.*)"]);
const isOnboardingRoute = createRouteMatcher(["/student/onboarding(.*)"]);

const ALLOWED_PUBLIC_PATHS = new Set([
  "/",
  "/about",
  "/contact",
  "/cookies",
  "/faqs",
  "/login",
  "/pricing",
  "/privacy",
  "/signup",
  "/terms",
  "/tools",
  "/waitlist",
  "/api/waitlist",
  "/api/auth/complete-onboarding",
  "/api/auth/student-metadata",
]);

const WAITLIST_BLOCKED_AUTH_PATHS = new Set(["/login", "/signup"]);

function isStaticAsset(pathname: string) {
  return /\.[a-zA-Z0-9]+$/.test(pathname);
}

function resolveRoleRedirect(role: unknown) {
  return role === "admin" ? "/admin/dashboard" : "/student/dashboard";
}

export default clerkMiddleware(async (auth, request) => {
  const { pathname } = request.nextUrl;
  const waitlistEnabled = process.env.NEXT_PUBLIC_WAITLIST_ENABLED === "true";

  if (waitlistEnabled && WAITLIST_BLOCKED_AUTH_PATHS.has(pathname)) {
    return NextResponse.redirect(new URL("/waitlist", request.url));
  }

  if (
    waitlistEnabled &&
    !ALLOWED_PUBLIC_PATHS.has(pathname) &&
    !isStaticAsset(pathname)
  ) {
    return NextResponse.redirect(new URL("/waitlist", request.url));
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
      return redirectToSignIn();
    }

    if (!userId) {
      return redirectToSignIn();
    }

    const client = await clerkClient();
    const user = await client.users.getUser(userId);
    const onboardingComplete = user.publicMetadata.onboardingComplete === true;
    const role = user.publicMetadata.role;

    if (!onboardingComplete && !isOnboardingRoute(request)) {
      return NextResponse.redirect(new URL("/student/onboarding", request.url));
    }

    if (onboardingComplete && isOnboardingRoute(request)) {
      return NextResponse.redirect(new URL(resolveRoleRedirect(role), request.url));
    }
  }
});

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};
