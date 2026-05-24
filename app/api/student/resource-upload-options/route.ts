import { NextResponse } from "next/server";

import { requireStudentUser } from "@/lib/auth/current-user";
import { getStudentResourceUploadOptionsForUser } from "@/lib/student-resource-upload-options";
import { rateLimit } from "@/lib/redis";

export const runtime = "nodejs";

export async function GET() {
  const user = await requireStudentUser();
  const limit = await rateLimit({
    key: `studora:ratelimit:resource-upload-options:${user.id}`,
    limit: 20,
    windowSeconds: 60,
  });

  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many upload option requests. Try again shortly." },
      {
        headers: { "Retry-After": String(limit.resetSeconds) },
        status: 429,
      },
    );
  }

  const options = await getStudentResourceUploadOptionsForUser(user);

  return NextResponse.json(options);
}
