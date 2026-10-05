import { NextResponse } from "next/server";
import { ConvexHttpClient } from "convex/browser";
import { api } from "@/convex/_generated/api";
import { requireStudentUser } from "@/lib/auth/current-user";

export async function GET() {
  const user = await requireStudentUser();
  const headers = { "Cache-Control": "private, no-store" };
  try {
    const url = process.env.NEXT_PUBLIC_CONVEX_URL ?? process.env.CONVEX_URL;
    if (!url) throw new Error("Chat service is not configured");
    const conversations = await new ConvexHttpClient(url).query(
      api.conversations.listForUser,
      { userId: user.id },
    );
    let unreadChats = 0;
    for (const chat of conversations) {
      if (chat.unreadCount > 0) unreadChats += 1;
    }
    return NextResponse.json(
      { unreadChats, totalChats: conversations.length },
      { headers },
    );
  } catch (error) {
    console.error("Chat summary unavailable", error);
    return NextResponse.json(
      { error: "Your chat counts are unavailable. Please try again." },
      { status: 503, headers },
    );
  }
}
