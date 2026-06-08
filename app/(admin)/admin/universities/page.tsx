import {
  ChevronDown,
  Download,
  FileText,
  Landmark,
  MapPin,
  Search,
  TrendingUp,
  Users,
} from "lucide-react";

import type { Prisma } from "@/app/generated/prisma/client";
import prisma from "@/lib/prisma";
import { UniversityRowActions } from "../_components/AcademicRecordRowActions";
import { AddUniversityModal } from "../_components/universities/AddUniversityModal";

export const revalidate = 120;

function formatNumber(value: number) {
  return new Intl.NumberFormat("en-US").format(value);
}

function formatEnumLabel(value: string) {
  return value
    .toLowerCase()
    .split("_")
    .map((word) => word[0]?.toUpperCase() + word.slice(1))
    .join(" ");
}

function getSearchParamValue(value: string | string[] | undefined) {
  return (Array.isArray(value) ? value[0] : value) ?? null;
}

function getStatusTone(status: string) {
  return status === "Active"
    ? "border-emerald-500/18 bg-emerald-500/14 text-emerald-200"
    : "border-amber-500/18 bg-amber-500/12 text-amber-200";
}

function getAvatarTone(index: number) {
  const tones = [
    "bg-[linear-gradient(135deg,#f8fafc,#c084fc)] text-slate-900",
    "bg-[linear-gradient(135deg,#dbeafe,#f9a8d4)] text-slate-900",
    "bg-[linear-gradient(135deg,#fef3c7,#34d399)] text-slate-900",
  ];

  return tones[index % tones.length];
}

function getInstitutionCode({
  code,
  name,
  shortName,
}: {
  code: string | null;
  name: string;
  shortName: string | null;
}) {
  const fallback = name
    .split(/\s+/)
    .map((word) => word[0])
    .join("")
    .slice(0, 5)
    .toUpperCase();

  return shortName ?? code ?? fallback;
}

function SelectFilter({ label }: { label: string }) {
  return (
    <button className="inline-flex h-9 items-center justify-between gap-3 rounded-[10px] border border-[#25314d] bg-[#0b1120] px-3 text-[12px] font-medium text-slate-200 transition hover:border-indigo-500/25">
      {label}
      <ChevronDown size={13} className="text-slate-500" />
    </button>
  );
}

async function getAdminUniversitiesPageData(searchQuery: string | null) {
  const normalizedQuery = searchQuery?.trim() || null;
  const universityWhere: Prisma.InstitutionWhereInput = {
    deletedAt: null,
    ...(normalizedQuery
      ? {
          OR: [
            { code: { contains: normalizedQuery.toUpperCase() } },
            { name: { contains: normalizedQuery, mode: "insensitive" } },
            { shortName: { contains: normalizedQuery, mode: "insensitive" } },
            { state: { contains: normalizedQuery, mode: "insensitive" } },
            { city: { contains: normalizedQuery, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  const [
    universities,
    totalUniversities,
    activeUniversities,
    totalStudents,
    totalResources,
  ] = await Promise.all([
    prisma.institution.findMany({
      where: universityWhere,
      orderBy: [{ isActive: "desc" }, { type: "asc" }, { name: "asc" }],
      include: {
        _count: {
          select: {
            faculties: { where: { deletedAt: null } },
            resources: { where: { deletedAt: null } },
            studentProfiles: true,
          },
        },
      },
    }),
    prisma.institution.count({ where: { deletedAt: null } }),
    prisma.institution.count({ where: { deletedAt: null, isActive: true } }),
    prisma.studentProfile.count(),
    prisma.resource.count({ where: { deletedAt: null } }),
  ]);

  return {
    searchQuery: normalizedQuery,
    stats: [
      {
        delta: `${formatNumber(activeUniversities)} active`,
        icon: Landmark,
        iconBg: "bg-violet-500/10 border-violet-500/20 text-violet-300",
        label: "Universities",
        sub: "institution records",
        value: formatNumber(totalUniversities),
      },
      {
        delta: "available",
        icon: Users,
        iconBg: "bg-emerald-500/10 border-emerald-500/20 text-emerald-300",
        label: "Students",
        sub: "mapped profiles",
        value: formatNumber(totalStudents),
      },
      {
        delta: "published",
        icon: FileText,
        iconBg: "bg-blue-500/10 border-blue-500/20 text-blue-300",
        label: "Resources",
        sub: "attached materials",
        value: formatNumber(totalResources),
      },
      {
        delta: `${formatNumber(universities.length)} shown`,
        icon: Landmark,
        iconBg: "bg-amber-500/10 border-amber-500/20 text-amber-300",
        label: "Filtered",
        sub: "current table",
        value: formatNumber(universities.length),
      },
    ],
    universities: universities.map((university) => ({
      city: university.city,
      code: getInstitutionCode(university),
      description: university.description,
      displayCity: university.city ?? "Unknown city",
      displayOwnership: formatEnumLabel(university.ownership),
      displayState: university.state ?? "Unknown state",
      displayType: formatEnumLabel(university.type),
      faculties: formatNumber(university._count.faculties),
      id: university.id,
      isActive: university.isActive,
      name: university.name,
      ownership: university.ownership,
      resources: formatNumber(university._count.resources),
      shortName: university.shortName,
      state: university.state,
      status: university.isActive ? "Active" : "Inactive",
      students: formatNumber(university._count.studentProfiles),
      type: university.type,
      website: university.website,
    })),
  };
}

export default async function AdminUniversitiesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string | string[] }>;
}) {
  const query = await searchParams;
  const { stats, universities, searchQuery } = await getAdminUniversitiesPageData(
    getSearchParamValue(query.q),
  );

  return (
    <div className="mx-auto w-full max-w-[1240px] space-y-4">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-[24px] font-semibold tracking-[-0.03em] text-slate-50">
            Universities
          </h1>
          <p className="mt-1.5 text-[13px] text-slate-400">
            Manage institution records used by student onboarding and academic
            mapping.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button className="inline-flex h-10 items-center gap-2 rounded-[11px] border border-[#25314d] bg-[#0b1120] px-4 text-[13px] font-medium text-slate-100 transition hover:border-indigo-500/25 hover:bg-[#10172a]">
            <Download size={14} />
            Export Universities
          </button>
          <AddUniversityModal />
        </div>
      </div>

      <section className="rounded-[18px] border border-[#1c2740] bg-[#0d1326] p-3 shadow-[0_12px_30px_rgba(0,0,0,0.16)]">
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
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
              <div className="mt-2 flex items-end justify-between gap-2">
                <h3 className="text-[20px] font-semibold leading-none tracking-[-0.04em] text-slate-50">
                  {stat.value}
                </h3>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-1.5 py-0.5 text-[9.5px] font-semibold text-emerald-300">
                  <TrendingUp className="h-2.5 w-2.5" />
                  {stat.delta}
                </span>
              </div>
              <p className="mt-1 text-[10.5px] text-slate-500">{stat.sub}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="relative rounded-[18px] border border-[#1c2740] bg-[#0d1326] shadow-[0_12px_30px_rgba(0,0,0,0.16)]">
        <div className="border-b border-[#1a2238] bg-[#10172b]/65 px-4 py-3">
          <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
            <form
              action="/admin/universities"
              className="flex h-9 min-w-0 items-center gap-2 rounded-[10px] border border-[#25314d] bg-[#0b1120] px-3 sm:w-[320px] lg:w-[420px]"
            >
              <Search size={15} className="shrink-0 text-slate-500" />
              <input
                name="q"
                defaultValue={searchQuery ?? ""}
                placeholder="Search universities..."
                className="w-full border-none bg-transparent text-[12px] text-slate-100 outline-none placeholder:text-slate-500"
              />
            </form>

            <div className="flex flex-wrap gap-2">
              <SelectFilter label="All Ownership" />
              <SelectFilter label="All Types" />
              <SelectFilter label="All Status" />
            </div>
          </div>
        </div>

        <div className="no-scrollbar overflow-x-auto">
          <table className="w-full min-w-[960px] border-collapse">
            <thead>
              <tr className="bg-[#0f1629]">
                <th className="w-[30%] border-b border-[#1a2238] px-4 py-3 text-left text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  University
                </th>
                <th className="w-[12%] border-b border-[#1a2238] px-3 py-3 text-left text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Ownership
                </th>
                <th className="w-[14%] border-b border-[#1a2238] px-3 py-3 text-left text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Location
                </th>
                <th className="w-[10%] border-b border-[#1a2238] px-3 py-3 text-left text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Faculties
                </th>
                <th className="w-[10%] border-b border-[#1a2238] px-3 py-3 text-left text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Students
                </th>
                <th className="w-[10%] border-b border-[#1a2238] px-3 py-3 text-left text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Status
                </th>
                <th className="w-[8%] border-b border-[#1a2238] px-4 py-3 text-center text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Actions
                </th>
              </tr>
            </thead>

            <tbody>
              {universities.length > 0 ? (
                universities.map((university, index) => (
                  <tr
                    key={university.id}
                    className="border-b border-[#1a2238] transition hover:bg-white/[0.015] last:border-b-0"
                  >
                    <td className="px-4 py-3.5">
                      <div className="flex min-w-0 items-center gap-3">
                        <div
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold ${getAvatarTone(index)}`}
                        >
                          {university.code}
                        </div>
                        <div className="min-w-0">
                          <div className="truncate text-[12.5px] font-medium text-slate-100">
                            {university.name}
                          </div>
                          <div className="mt-0.5 truncate text-[10.5px] text-slate-500">
                            {university.displayType} / {university.resources} resources
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="px-3 py-3.5 text-[12px] text-slate-400">
                      {university.displayOwnership}
                    </td>

                    <td className="px-3 py-3.5">
                      <span className="inline-flex items-center gap-1.5 text-[12px] text-slate-400">
                        <MapPin className="h-3.5 w-3.5 text-slate-500" />
                        {university.displayCity}, {university.displayState}
                      </span>
                    </td>

                    <td className="px-3 py-3.5 text-[12px] text-slate-400">
                      {university.faculties}
                    </td>

                    <td className="px-3 py-3.5 text-[12px] text-slate-400">
                      {university.students}
                    </td>

                    <td className="px-3 py-3.5">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-[10.5px] ${getStatusTone(university.status)}`}
                      >
                        {university.status}
                      </span>
                    </td>

                    <td className="px-4 py-3.5">
                      <UniversityRowActions university={university} />
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-[12px] text-slate-500">
                    No universities match this search.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
