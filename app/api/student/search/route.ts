import { NextResponse } from "next/server";

import { checkApiRateLimit } from "@/lib/api-rate-limit";
import { requireStudentUser } from "@/lib/auth/current-user";
import { getStudentSearchData } from "@/lib/student-search";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const user = await requireStudentUser();
  const limited = await checkApiRateLimit({
    key: `studora:ratelimit:student-search:${user.id}`,
    limit: 45,
    message: "Too many search requests. Try again shortly.",
    windowSeconds: 60,
  });

  if (limited) return limited;

  const { searchParams } = new URL(request.url);
  const query = searchParams.get("q") ?? "";

  const data = await getStudentSearchData(query);

  return NextResponse.json(data, {
    headers: {
      "Cache-Control": "private, no-store",
    },
  });
}
