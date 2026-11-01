import LandingPage from "@/components/LandingPage";
import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { getGuestHomeFeed } from "@/lib/student-home-feed";
import { StudentFeedCard } from "@/app/(student)/student/_components/student-feed-card";
import { StudentMobileBottomNav } from "@/app/(student)/student/_components/student-mobile-bottom-nav";
import { StudentAccountDrawerProvider } from "@/app/(student)/student/_components/student-account-drawer";

export default async function Home({ searchParams }: { searchParams: Promise<{ course?: string }> }) {
  if ((await auth()).userId) redirect("/student/home");
  const { course } = await searchParams;
  const courseId = typeof course === "string" && /^[0-9a-f-]{36}$/i.test(course) ? course : undefined;
  const items = await getGuestHomeFeed(courseId);
  return <>
    <div className="hidden md:block"><LandingPage /></div>
    <main className="min-h-dvh bg-white pb-24 text-slate-950 dark:bg-[#0d0d0d] dark:text-white md:hidden">
      <StudentAccountDrawerProvider guest>
      {courseId ? <Link href="/guest/courses" className="block border-b border-slate-200 p-3 text-sm dark:border-white/10">Back to courses</Link> : null}
      {items.map((item) => <StudentFeedCard key={item.id} active={false} item={item} showUniversity viewer={{ userId: "guest", imageUrl: null, initials: "" }} />)}
      <div data-guest-feed-end={items.length ? "true" : undefined} className="px-6 py-7 text-center">
        <p className="text-xs text-slate-500">{items.length ? "You’ve reached the end of the guest preview." : "No resources to preview here yet."}</p>
        <Link href="/login" className="mt-2 inline-flex min-h-10 items-center text-sm font-semibold text-[#1d9bf0]">Explore more on Studora</Link>
      </div>
      <StudentMobileBottomNav guest />
      </StudentAccountDrawerProvider>
    </main>
  </>;
}
