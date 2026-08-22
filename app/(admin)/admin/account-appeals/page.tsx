import Link from "next/link";
import {
  AccountAppealStatus,
  type Prisma,
} from "@/app/generated/prisma/client";
import prisma from "@/lib/prisma";
import { updateAccountAppeal } from "./actions";

export const dynamic = "force-dynamic";

function getSearchParamValue(value: string | string[] | undefined) {
  return (Array.isArray(value) ? value[0] : value) ?? null;
}

function normalizeStatus(value: string | null | undefined) {
  const normalized = value?.toUpperCase();

  return normalized && normalized in AccountAppealStatus
    ? normalized as AccountAppealStatus
    : null;
}

function formatDate(value: Date) {
  return new Intl.DateTimeFormat("en-US", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(value);
}

function formatName(user: {
  email: string;
  firstName: string | null;
  lastName: string | null;
}) {
  return [user.firstName, user.lastName].filter(Boolean).join(" ").trim() || user.email;
}

function statusTone(status: AccountAppealStatus) {
  if (status === AccountAppealStatus.OPEN) {
    return "border-amber-500/18 bg-amber-500/14 text-amber-200";
  }
  if (status === AccountAppealStatus.REVIEWING) {
    return "border-sky-500/18 bg-sky-500/14 text-sky-200";
  }
  if (status === AccountAppealStatus.ACCEPTED) {
    return "border-emerald-500/18 bg-emerald-500/14 text-emerald-200";
  }

  return "border-slate-500/18 bg-slate-500/10 text-slate-300";
}

function filterHref(status: AccountAppealStatus | null) {
  return status ? `/admin/account-appeals?status=${status}` : "/admin/account-appeals";
}

export default async function AdminAccountAppealsPage({
  searchParams,
}: {
  searchParams?: Promise<{ status?: string | string[] }>;
}) {
  const query = await searchParams;
  const status = normalizeStatus(getSearchParamValue(query?.status));
  const where: Prisma.AccountAppealWhereInput = status ? { status } : {};
  const [appeals, counts] = await Promise.all([
    prisma.accountAppeal.findMany({
      orderBy: { createdAt: "desc" },
      take: 50,
      where,
      include: {
        reviewedBy: {
          select: { email: true, firstName: true, lastName: true },
        },
        user: {
          select: {
            email: true,
            firstName: true,
            id: true,
            lastName: true,
            status: true,
            username: true,
          },
        },
      },
    }),
    Promise.all(
      Object.values(AccountAppealStatus).map(async (item) => [
        item,
        await prisma.accountAppeal.count({ where: { status: item } }),
      ] as const),
    ),
  ]);
  const countByStatus = new Map(counts);

  return (
    <div className="mx-auto w-full max-w-[1240px] space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-[24px] font-semibold tracking-[-0.03em] text-slate-50">
            Account Appeals
          </h1>
          <p className="mt-1.5 text-[13px] text-slate-400">
            Review suspension appeals submitted from the mobile app.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Link
          href={filterHref(null)}
          className={`rounded-full border px-3 py-1.5 text-[12px] font-semibold ${!status ? "border-indigo-500/30 bg-indigo-500/15 text-indigo-100" : "border-[#25314d] bg-[#0b1120] text-slate-300"}`}
        >
          All
        </Link>
        {Object.values(AccountAppealStatus).map((item) => (
          <Link
            key={item}
            href={filterHref(item)}
            className={`rounded-full border px-3 py-1.5 text-[12px] font-semibold ${status === item ? "border-indigo-500/30 bg-indigo-500/15 text-indigo-100" : "border-[#25314d] bg-[#0b1120] text-slate-300"}`}
          >
            {item.toLowerCase()} ({countByStatus.get(item) ?? 0})
          </Link>
        ))}
      </div>

      <section className="overflow-hidden rounded-[18px] border border-[#1c2740] bg-[#0d1326] shadow-[0_12px_30px_rgba(0,0,0,0.16)]">
        {appeals.length === 0 ? (
          <div className="px-5 py-12 text-center">
            <p className="text-[14px] font-semibold text-slate-200">No appeals found</p>
            <p className="mt-1 text-[12px] text-slate-500">Appeals submitted by suspended users will appear here.</p>
          </div>
        ) : (
          <div className="divide-y divide-[#1c2740]">
            {appeals.map((appeal) => {
              const userName = formatName(appeal.user);

              return (
                <article key={appeal.id} className="grid gap-4 px-4 py-4 lg:grid-cols-[1fr_340px]">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/admin/users/${appeal.user.id}`}
                        className="text-[14px] font-semibold text-slate-50 hover:text-indigo-200"
                      >
                        {userName}
                      </Link>
                      <span className={`rounded-full border px-2 py-0.5 text-[10.5px] font-semibold uppercase tracking-[0.06em] ${statusTone(appeal.status)}`}>
                        {appeal.status.toLowerCase()}
                      </span>
                      <span className="text-[11px] text-slate-500">
                        {formatDate(appeal.createdAt)}
                      </span>
                    </div>
                    <p className="mt-1 text-[12px] text-slate-500">
                      {appeal.user.email} {appeal.user.username ? `@${appeal.user.username}` : ""}
                    </p>
                    {appeal.reasonSnapshot ? (
                      <div className="mt-3 rounded-[12px] border border-rose-500/15 bg-rose-500/10 px-3 py-2">
                        <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-rose-200/80">Suspension reason</p>
                        <p className="mt-1 text-[12.5px] leading-5 text-rose-100">{appeal.reasonSnapshot}</p>
                      </div>
                    ) : null}
                    <div className="mt-3 rounded-[12px] border border-[#25314d] bg-[#0b1120] px-3 py-2">
                      <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500">Student appeal</p>
                      <p className="mt-1 whitespace-pre-wrap text-[13px] leading-5 text-slate-200">{appeal.message}</p>
                    </div>
                    {appeal.resolutionNote ? (
                      <p className="mt-2 text-[12px] leading-5 text-slate-500">
                        Review note: {appeal.resolutionNote}
                        {appeal.reviewedBy ? ` - ${formatName(appeal.reviewedBy)}` : ""}
                      </p>
                    ) : null}
                  </div>

                  <form action={updateAccountAppeal} className="space-y-2 rounded-[13px] border border-[#25314d] bg-[#0b1120] p-3">
                    <input type="hidden" name="appealId" value={appeal.id} />
                    <label className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500" htmlFor={`note-${appeal.id}`}>
                      Review note
                    </label>
                    <textarea
                      id={`note-${appeal.id}`}
                      name="note"
                      maxLength={500}
                      placeholder="Explain the decision before accepting or rejecting."
                      className="min-h-[92px] w-full resize-none rounded-[10px] border border-[#25314d] bg-[#080d1a] px-3 py-2 text-[13px] text-slate-100 outline-none placeholder:text-slate-600 focus:border-indigo-500/40"
                    />
                    <div className="flex flex-wrap gap-2">
                      <button
                        className="rounded-full border border-sky-500/20 bg-sky-500/10 px-3 py-1.5 text-[12px] font-semibold text-sky-100"
                        name="status"
                        type="submit"
                        value={AccountAppealStatus.REVIEWING}
                      >
                        Reviewing
                      </button>
                      <button
                        className="rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1.5 text-[12px] font-semibold text-emerald-100"
                        name="status"
                        type="submit"
                        value={AccountAppealStatus.ACCEPTED}
                      >
                        Accept
                      </button>
                      <button
                        className="rounded-full border border-rose-500/20 bg-rose-500/10 px-3 py-1.5 text-[12px] font-semibold text-rose-100"
                        name="status"
                        type="submit"
                        value={AccountAppealStatus.REJECTED}
                      >
                        Reject
                      </button>
                    </div>
                  </form>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
