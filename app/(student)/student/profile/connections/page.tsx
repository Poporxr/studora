import Link from "next/link";
import { notFound } from "next/navigation";
import { Check, UsersRound } from "lucide-react";
import { requireStudentUser } from "@/lib/auth/current-user";
import prisma from "@/lib/prisma";
import { getStudentConnections } from "@/lib/student-connections";
import { StudentAvatar } from "../../_components/student-avatar";
import { StudentBackButton } from "../../_components/student-back-button";
import { ProfileSubscriptionControls } from "../../_components/profile-subscription-controls";

export default async function ConnectionsPage({
  searchParams,
}: {
  searchParams: Promise<{ userId?: string; tab?: string; page?: string }>;
}) {
  const viewer = await requireStudentUser();
  const query = await searchParams;
  const userId = query.userId ?? viewer.id;
  if (
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      userId,
    )
  )
    notFound();
  const tab = query.tab === "following" ? "following" : "followers";
  const page = Math.max(1, Math.min(500, Math.floor(Number(query.page) || 1)));
  const target = await prisma.user.findFirst({
    where: { id: userId, deletedAt: null, status: "ACTIVE" },
    select: {
      firstName: true,
      lastName: true,
      username: true,
      _count: {
        select: {
          followers: {
            where: { follower: { deletedAt: null, status: "ACTIVE" } },
          },
          following: {
            where: { following: { deletedAt: null, status: "ACTIVE" } },
          },
        },
      },
    },
  });
  if (!target) notFound();
  const data = await getStudentConnections(userId, viewer.id, tab, page);
  const name =
    [target.firstName, target.lastName].filter(Boolean).join(" ") ||
    target.username ||
    "Connections";
  const base = `/student/profile/connections?userId=${encodeURIComponent(userId)}`;
  return (
    <div className="mx-auto min-h-full w-full max-w-[680px] bg-[var(--student-app-bg)] text-[var(--student-text)] md:border-x md:border-[var(--student-border)]">
      <header className="sticky top-0 z-30 border-b border-[var(--student-border)] bg-[var(--student-app-bg)]">
        <div className="flex h-14 items-center gap-3 px-3">
          <StudentBackButton
            href={
              userId === viewer.id
                ? "/student/profile"
                : `/student/user-profile/${userId}`
            }
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full hover:bg-[var(--student-surface-alt)]"
          />
          <h1 className="truncate text-base font-bold">{name}</h1>
        </div>
        <nav className="grid grid-cols-2" aria-label="Connections">
          {(["followers", "following"] as const).map((value) => (
            <Link
              key={value}
              href={`${base}&tab=${value}`}
              aria-current={tab === value ? "page" : undefined}
              className={`border-b-2 py-3 text-center text-sm font-semibold ${tab === value ? "border-[var(--student-accent)]" : "border-transparent text-[var(--student-text-muted)]"}`}
            >
              {value === "followers" ? "Followers" : "Following"}{" "}
              <span className="ml-1 text-xs text-[var(--student-text-muted)]">
                {target._count[value].toLocaleString()}
              </span>
            </Link>
          ))}
        </nav>
      </header>
      <div className="divide-y divide-[var(--student-border)]">
        {data.people.map((person) => (
          <div key={person.id} className="flex items-center gap-3 px-4 py-3">
            <Link
              href={`/student/user-profile/${person.id}`}
              className="flex min-w-0 flex-1 items-center gap-3"
            >
              <StudentAvatar
                name={person.name}
                initials={person.initials}
                imageUrl={person.imageUrl}
                subscriptionBadge={person.subscriptionBadge}
                size={42}
              />
              <div className="min-w-0">
                <p className="flex items-center gap-1.5 text-sm font-bold">
                  <span className="truncate">{person.name}</span>
                  {person.verified ? (
                    <span className="flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full bg-[var(--student-accent)] text-white">
                      <Check size={9} strokeWidth={3} />
                    </span>
                  ) : null}
                </p>
                <p className="truncate text-xs text-[var(--student-text-muted)]">
                  {person.handle ?? person.department}
                </p>
              </div>
            </Link>
            {person.id !== viewer.id ? (
              <ProfileSubscriptionControls
                initialSubscribed={person.following}
                userId={person.id}
              />
            ) : null}
          </div>
        ))}
      </div>
      {!data.people.length ? (
        <div className="px-5 py-16 text-center">
          <UsersRound className="mx-auto mb-3 h-7 w-7 text-[var(--student-text-muted)]" />
          <h2 className="text-sm font-semibold">
            {tab === "followers"
              ? "No followers yet"
              : "Not following anyone yet"}
          </h2>
        </div>
      ) : null}
      {page > 1 || data.hasMore ? (
        <nav
          aria-label="Connections pagination"
          className="flex justify-between px-5 py-5 text-sm font-semibold text-[var(--student-accent)]"
        >
          {page > 1 ? (
            <Link href={`${base}&tab=${tab}&page=${page - 1}`}>Previous</Link>
          ) : (
            <span />
          )}
          {data.hasMore ? (
            <Link href={`${base}&tab=${tab}&page=${page + 1}`}>Next</Link>
          ) : null}
        </nav>
      ) : null}
    </div>
  );
}
