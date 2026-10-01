import { redirect } from "next/navigation";

// Keep previously shared URLs working; resource detail pages are retired.
export default async function StudentResourcePage({ params }: { params: Promise<{ resourceId: string }> }) {
  const { resourceId } = await params;
  redirect(`/student/home?document=${encodeURIComponent(resourceId)}`);
}
