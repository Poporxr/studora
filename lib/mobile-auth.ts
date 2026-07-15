import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

export async function requireMobileAuth(request: Request) {
  const secret = request.headers.get("x-mobile-secret");

  if (!process.env.MOBILE_APP_SECRET || secret !== process.env.MOBILE_APP_SECRET) {
    return {
      userId: null,
      errorResponse: NextResponse.json({ error: "Forbidden: Invalid or missing mobile app secret." }, { status: 403 }),
    };
  }

  const { userId } = await auth();

  if (!userId) {
    return {
      userId: null,
      errorResponse: NextResponse.json({ error: "Unauthorized: Invalid or missing user session." }, { status: 401 }),
    };
  }

  return { userId, errorResponse: null };
}
