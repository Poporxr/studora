import {
  ArrowDownToLine,
  Building2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  ListChecks,
  Mail,
  Search,
  TrendingUp,
  UserPlus,
} from "lucide-react";
import Link from "next/link";

import { getSupabaseAdmin } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

const waitlistPageSize = 10;

type WaitlistSignup = {
  id: string | number | null;
  email: string | null;
  matric_no: string | null;
  department: string | null;
  source: string | null;
  newsletter_opt_in: boolean | null;
  created_at: string | null;
};

async function getWaitlistSignups(page: number) {
  const from = (page - 1) * waitlistPageSize;
  const to = from + waitlistPageSize - 1;

  try {
    const supabase = getSupabaseAdmin();
    const { data, error, count } = await supabase
      .from("waitlist_signups")
      .select("id,email,matric_no,department,source,newsletter_opt_in,created_at", {
        count: "exact",
      })
      .order("created_at", { ascending: false })
      .range(from, to);

    if (error) {
      return {
        signups: [],
        totalCount: 0,
        error:
          error.code === "42P01"
            ? "The waitlist_signups table has not been created yet."
            : error.message,
      };
    }

    return {
      signups: (data ?? []) as WaitlistSignup[],
      totalCount: count ?? 0,
      error: null,
    };
  } catch {
    return {
      signups: [],
      totalCount: 0,
      error: "Waitlist storage is not configured yet.",
    };
  }
}

function formatDate(value: string | null) {
  if (!value) return "Unknown";

  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(value));
}

function formatTime(value: string | null) {
  if (!value) return "No timestamp";

  return new Intl.DateTimeFormat("en", {
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(value));
}

function initials(email: string | null) {
  const name = email?.split("@")[0]?.replace(/[._-]+/g, " ") ?? "Waitlist";

  return name
    .split(" ")
    .map((part) => part[0] ?? "")
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function uniqueCount(signups: WaitlistSignup[], key: keyof WaitlistSignup) {
  return new Set(signups.map((signup) => signup[key]).filter(Boolean)).size;
}

function pageHref(page: number) {
  return `/admin/waitlist?page=${page}`;
}

export default async function AdminWaitlistPage({
  searchParams,
}: {
  searchParams?: Promise<{ page?: string | string[] }>;
}) {
  const resolvedSearchParams = await searchParams;
  const pageParam = Array.isArray(resolvedSearchParams?.page)
    ? resolvedSearchParams?.page[0]
    : resolvedSearchParams?.page;
  const currentPage = Math.max(Number(pageParam) || 1, 1);
  const { signups, totalCount, error } = await getWaitlistSignups(currentPage);
  const totalPages = Math.max(Math.ceil(totalCount / waitlistPageSize), 1);
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const firstItem = totalCount === 0 ? 0 : (safeCurrentPage - 1) * waitlistPageSize + 1;
  const lastItem = Math.min(safeCurrentPage * waitlistPageSize, totalCount);
  const latestSignup = signups[0]?.created_at ?? null;
  const newsletterCount = signups.filter(
    (signup) => signup.newsletter_opt_in,
  ).length;

  const stats = [
    {
      label: "Total Waitlist",
      value: totalCount.toLocaleString(),
      sub: "all entries",
      icon: ListChecks,
      iconBg: "bg-violet-500/10 border-violet-500/20 text-violet-300",
    },
    {
      label: "Departments",
      value: uniqueCount(signups, "department").toLocaleString(),
      sub: "unique interests",
      icon: Building2,
      iconBg: "bg-emerald-500/10 border-emerald-500/20 text-emerald-300",
    },
    {
      label: "Newsletter Opt-In",
      value: newsletterCount.toLocaleString(),
      sub: "ready for updates",
      icon: Mail,
      iconBg: "bg-sky-500/10 border-sky-500/20 text-sky-300",
    },
    {
      label: "Latest Signup",
      value: latestSignup ? formatDate(latestSignup) : "None",
      sub: latestSignup ? formatTime(latestSignup) : "no entries yet",
      icon: Clock3,
      iconBg: "bg-amber-500/10 border-amber-500/20 text-amber-300",
    },
    {
      label: "Sources",
      value: uniqueCount(signups, "source").toLocaleString(),
      sub: "tracked channels",
      icon: TrendingUp,
      iconBg: "bg-blue-500/10 border-blue-500/20 text-blue-300",
    },
  ] as const;

  return (
    <div className="mx-auto w-full max-w-[1240px] space-y-4">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-[24px] font-semibold tracking-[-0.03em] text-slate-50">
            Waitlist
          </h1>
          <p className="mt-1.5 text-[13px] text-slate-400">
            Review early access signups and student demand signals.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button className="inline-flex h-10 items-center gap-2 rounded-[11px] border border-[#25314d] bg-[#0b1120] px-4 text-[13px] font-medium text-slate-100 transition hover:border-indigo-500/25 hover:bg-[#10172a]">
            <ArrowDownToLine size={14} />
            Export Waitlist
          </button>
          <button className="inline-flex h-10 items-center gap-2 rounded-[11px] border border-indigo-500/20 bg-gradient-to-br from-indigo-500 to-indigo-700 px-4 text-[13px] font-medium text-white shadow-[0_12px_24px_rgba(79,70,229,0.16)] transition hover:from-indigo-400 hover:to-indigo-600">
            <UserPlus size={14} />
            Add Entry
          </button>
        </div>
      </div>

      {error ? (
        <div className="rounded-[14px] border border-amber-500/20 bg-amber-500/10 px-4 py-3 text-[13px] text-amber-100">
          {error}
        </div>
      ) : null}

      <section className="rounded-[18px] border border-[#1c2740] bg-[#0d1326] p-3 shadow-[0_12px_30px_rgba(0,0,0,0.16)]">
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-[repeat(5,minmax(0,1fr))]">
          {stats.map((stat) => (
            <article
              key={stat.label}
              className="group relative overflow-hidden rounded-[14px] border border-white/[0.06] bg-[linear-gradient(180deg,#10172b_0%,#0b1120_100%)] px-3.5 py-3 transition hover:border-violet-400/20"
            >
              <div className="flex items-start justify-between gap-2">
                <p className="truncate text-[10px] font-medium uppercase tracking-[0.08em] text-slate-500">
                  {stat.label}
                </p>
                <div
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-[7px] border ${stat.iconBg}`}
                >
                  <stat.icon className="h-3 w-3" strokeWidth={2} />
                </div>
              </div>

              <h3 className="mt-2 truncate text-[20px] font-semibold leading-none tracking-[-0.04em] text-slate-50">
                {stat.value}
              </h3>
              <p className="mt-1 text-[10.5px] text-slate-500">{stat.sub}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="relative rounded-[18px] border border-[#1c2740] bg-[#0d1326] shadow-[0_12px_30px_rgba(0,0,0,0.16)]">
        <div className="border-b border-[#1a2238] bg-[#10172b]/65 px-4 py-3">
          <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
            <div className="flex h-9 min-w-0 items-center gap-2 rounded-[10px] border border-[#25314d] bg-[#0b1120] px-3 sm:w-[320px] lg:w-[420px]">
              <Search size={15} className="shrink-0 text-slate-500" />
              <input
                placeholder="Search waitlist..."
                className="w-full border-none bg-transparent text-[12px] text-slate-100 outline-none placeholder:text-slate-500"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              <button className="inline-flex h-9 items-center rounded-[10px] border border-[#25314d] bg-[#0b1120] px-3 text-[12px] font-medium text-slate-200 transition hover:border-indigo-500/25">
                All Departments
              </button>
              <button className="inline-flex h-9 items-center rounded-[10px] border border-[#25314d] bg-[#0b1120] px-3 text-[12px] font-medium text-slate-200 transition hover:border-indigo-500/25">
                All Sources
              </button>
              <button className="inline-flex h-9 items-center rounded-[10px] border border-[#25314d] bg-[#0b1120] px-3 text-[12px] font-medium text-slate-200 transition hover:border-indigo-500/25">
                Newest First
              </button>
            </div>
          </div>
        </div>

        <div className="no-scrollbar overflow-x-auto">
          <table className="w-full min-w-[860px] border-collapse">
            <thead>
              <tr className="bg-[#0f1629]">
                <th className="w-[34%] border-b border-[#1a2238] px-4 py-3 text-left font-mono text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Student
                </th>
                <th className="w-[18%] border-b border-[#1a2238] px-3 py-3 text-left font-mono text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Matric No
                </th>
                <th className="w-[20%] border-b border-[#1a2238] px-3 py-3 text-left font-mono text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Department
                </th>
                <th className="w-[14%] border-b border-[#1a2238] px-3 py-3 text-left font-mono text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Source
                </th>
                <th className="w-[14%] border-b border-[#1a2238] px-3 py-3 text-left font-mono text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Joined
                </th>
              </tr>
            </thead>

            <tbody>
              {signups.length > 0 ? (
                signups.map((signup, index) => (
                  <tr
                    key={`${signup.email}-${signup.matric_no}-${index}`}
                    className="border-b border-[#1a2238] transition hover:bg-white/[0.015] last:border-b-0"
                  >
                    <td className="px-4 py-3.5">
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[linear-gradient(135deg,#f8fafc,#a5b4fc)] text-[10px] font-semibold text-slate-900">
                          {initials(signup.email)}
                        </div>
                        <div className="min-w-0">
                          <div className="truncate text-[12.5px] font-medium text-slate-100">
                            {signup.email ?? "No email"}
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="px-3 py-3.5 text-[12.5px] font-medium text-slate-100">
                      {signup.matric_no ?? "Not provided"}
                    </td>
                    <td className="px-3 py-3.5">
                      <span className="inline-flex max-w-full items-center truncate rounded-full border border-emerald-500/18 bg-emerald-500/14 px-2.5 py-0.5 text-[10.5px] text-emerald-200">
                        {signup.department ?? "Unknown"}
                      </span>
                    </td>
                    <td className="px-3 py-3.5 text-[12px] text-slate-400">
                      {signup.source?.replaceAll("_", " ") ?? "direct"}
                    </td>
                    <td className="px-3 py-3.5">
                      <div className="text-[12px] text-slate-300">
                        {formatDate(signup.created_at)}
                      </div>
                      <div className="mt-0.5 text-[10.5px] text-slate-500">
                        {formatTime(signup.created_at)}
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td
                    colSpan={5}
                    className="px-4 py-12 text-center text-[13px] text-slate-500"
                  >
                    No waitlist entries to show yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <div className="flex flex-col gap-3 rounded-[18px] border border-[#1c2740] bg-[#0d1326] px-4 py-3 shadow-[0_12px_30px_rgba(0,0,0,0.16)] sm:flex-row sm:items-center sm:justify-between">
        <p className="text-[12px] text-slate-500">
          Showing {firstItem} to {lastItem} of {totalCount.toLocaleString()} entries
        </p>

        <div className="flex items-center gap-1">
          <Link
            href={pageHref(Math.max(safeCurrentPage - 1, 1))}
            aria-disabled={safeCurrentPage === 1}
            className={`inline-flex h-8 w-8 items-center justify-center rounded-[10px] border border-[#25314d] bg-[#0b1120] text-slate-400 transition hover:border-indigo-500/25 hover:text-indigo-300 ${
              safeCurrentPage === 1 ? "pointer-events-none opacity-45" : ""
            }`}
          >
            <ChevronLeft size={14} />
          </Link>

          {Array.from({ length: totalPages }, (_, index) => index + 1).map((page) => (
            <Link
              key={page}
              href={pageHref(page)}
              className={`inline-flex h-8 w-8 items-center justify-center rounded-[10px] border text-[12px] font-medium transition ${
                page === safeCurrentPage
                  ? "border-indigo-500/20 bg-gradient-to-br from-indigo-500 to-indigo-700 text-white shadow-[0_12px_24px_rgba(79,70,229,0.16)]"
                  : "border-[#25314d] bg-[#0b1120] text-slate-400 hover:border-indigo-500/25 hover:text-indigo-300"
              }`}
            >
              {page}
            </Link>
          ))}

          <Link
            href={pageHref(Math.min(safeCurrentPage + 1, totalPages))}
            aria-disabled={safeCurrentPage === totalPages}
            className={`inline-flex h-8 w-8 items-center justify-center rounded-[10px] border border-[#25314d] bg-[#0b1120] text-slate-400 transition hover:border-indigo-500/25 hover:text-indigo-300 ${
              safeCurrentPage === totalPages ? "pointer-events-none opacity-45" : ""
            }`}
          >
            <ChevronRight size={14} />
          </Link>
        </div>
      </div>
    </div>
  );
}
