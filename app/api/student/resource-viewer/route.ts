import { NextResponse } from "next/server";
import { requireStudentUser } from "@/lib/auth/current-user";
import { getAccessibleStudentResource, studentResourceFileProxyUrl } from "@/lib/student-resource-access";

export async function GET(request: Request) {
  const user = await requireStudentUser();
  const id = new URL(request.url).searchParams.get("resourceId");
  if (!id) return NextResponse.json({ error: "Choose a document." }, { status: 400 });
  const resource = await getAccessibleStudentResource(id, user);
  const file = resource?.files[0];
  if (!resource || !file) return NextResponse.json({ error: "This document isn't available." }, { status: 404 });
  return NextResponse.json({ id: resource.id, title: resource.title, mimeType: file.mimeType, fileUrl: studentResourceFileProxyUrl(resource.id) }, { headers: { "Cache-Control": "private, no-store" } });
}
