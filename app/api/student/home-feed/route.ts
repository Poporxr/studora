import { NextResponse } from "next/server";

import {
  getStudentHomeFeedPage,
  type StudentHomeFeedTab,
} from "@/lib/student-home-feed";

export const dynamic = "force-dynamic";

const tabs = new Set<StudentHomeFeedTab>(["my-university", "across-universities"]);

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const tabParam = searchParams.get("tab") ?? "my-university";

  if (!tabs.has(tabParam as StudentHomeFeedTab)) {
    return NextResponse.json({ error: "Invalid feed tab." }, { status: 400 });
  }

  const limitParam = Number(searchParams.get("limit") ?? "12");
  const cursor = searchParams.get("cursor");
  const data = await getStudentHomeFeedPage({
    cursor,
    limit: Number.isFinite(limitParam) ? limitParam : undefined,
    tab: tabParam as StudentHomeFeedTab,
  });

  return NextResponse.json(data, {
    headers: {
      "Cache-Control": "private, no-store",
    },
  });
}
