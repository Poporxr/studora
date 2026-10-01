import { NextResponse } from "next/server";

import { checkApiRateLimit } from "@/lib/api-rate-limit";
import { requireStudentUser } from "@/lib/auth/current-user";
import type {
  DiscoveryCategory,
  DiscoveryMode,
} from "@/app/(student)/student/_components/student-search-types";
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

  const category = searchParams.get("category");
  const cursor = searchParams.get("cursor");
  const mode = searchParams.get("mode") ?? "for-you";
  const campusId = searchParams.get("campusId") ?? undefined;
  if (
    (category &&
      !["resources", "posts", "people", "courses", "universities"].includes(
        category,
      )) ||
    !["for-you", "trending", "university"].includes(mode) ||
    (cursor &&
      (!category ||
        !/^[0-3]:[0-9]{1,7}$/.test(cursor) ||
        Number(cursor.split(":")[1]) > 1000000)) ||
    (campusId &&
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        campusId,
      ))
  ) {
    return NextResponse.json(
      { error: "Invalid search parameters" },
      { status: 400 },
    );
  }
  const data = await getStudentSearchData(query, {
    category: (category as DiscoveryCategory | undefined) ?? undefined,
    cursor,
    mode: mode as DiscoveryMode,
    campusId,
    excludeFollowing: searchParams.get("excludeFollowing") === "true",
  });

  return NextResponse.json(data, {
    headers: {
      "Cache-Control": "private, no-store",
    },
  });
}
