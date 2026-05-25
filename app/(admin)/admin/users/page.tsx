import {
  ChevronLeft,
  ChevronRight,
  Download,
  GraduationCap,
  Search,
  ShieldCheck,
  TrendingDown,
  TrendingUp,
  UserRoundX,
  Users,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import {
  UserRole,
  UserStatus,
  type Prisma,
} from "@/app/generated/prisma/client";
import prisma from "@/lib/prisma";
import {
  getLatestProfileImageUrls,
  getResolvedProfileImageUrl,
} from "@/lib/profile-images";
import {
  countApprovedVerifiedUsers,
  getApprovedVerificationUserIds,
} from "@/lib/user-verifications";
import { AdminUserRowActions } from "../_components/users/AdminUserRowActions";
import { AdminUsersSelectFilter } from "../_components/users/AdminUsersSelectFilter";

export const revalidate = 120;

const adminTablePageSize = 12;

type UserFilterKey = "faculty" | "role" | "status";
type UserFilters = Record<UserFilterKey, string | null> & {
  page: number;
  query: string | null;
};
type UserFilterOption = {
  key: string;
  label: string;
  value: string | null;
};

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
});

function getSearchParamValue(value: string | string[] | undefined) {
  return (Array.isArray(value) ? value[0] : value) ?? null;
}

function getSearchParamNumber(value: string | string[] | undefined) {
  const parsed = Number.parseInt(getSearchParamValue(value) ?? "", 10);

  return Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
}

function normalizeCode(value: string | null | undefined) {
  return value?.replace(/[^a-zA-Z0-9]/g, "").toUpperCase() ?? null;
}

function normalizeUserRole(value: string | null | undefined) {
  const normalized = value?.toUpperCase();

  return normalized && normalized in UserRole ? (normalized as UserRole) : null;
}

function normalizeUserStatus(value: string | null | undefined) {
  const normalized = value?.toUpperCase();

  return normalized && normalized in UserStatus
    ? (normalized as UserStatus)
    : null;
}

function formatEnumLabel(value: string) {
  return value
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function formatNumber(value: number) {
  return new Intl.NumberFormat("en-US").format(value);
}

function formatPercent(value: number, total: number) {
  if (total === 0) {
    return "0%";
  }

  return `${((value / total) * 100).toFixed(1)}%`;
}

function formatUserName(user: {
  email: string;
  firstName: string | null;
  lastName: string | null;
  username: string | null;
}) {
  const name = [user.firstName, user.lastName].filter(Boolean).join(" ").trim();

  return name || user.username || user.email;
}

function initials(name: string) {
  return name
    .split(" ")
    .map((part) => part[0] ?? "")
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function getAvatarTone(index: number) {
  const tones = [
    "bg-[linear-gradient(135deg,#f8fafc,#c084fc)] text-slate-900",
    "bg-[linear-gradient(135deg,#fef3c7,#34d399)] text-slate-900",
    "bg-[linear-gradient(135deg,#dbeafe,#f9a8d4)] text-slate-900",
    "bg-[linear-gradient(135deg,#fde68a,#fb7185)] text-slate-900",
    "bg-[linear-gradient(135deg,#f5d0fe,#93c5fd)] text-slate-900",
    "bg-[linear-gradient(135deg,#fbcfe8,#93c5fd)] text-slate-900",
  ];

  return tones[index % tones.length];
}

function getRoleTone(role: UserRole) {
  if (role === UserRole.ADMIN) {
    return "border-blue-500/18 bg-blue-500/14 text-blue-200";
  }

  return "border-violet-500/18 bg-violet-500/14 text-violet-200";
}

function getStatusTone(status: UserStatus) {
  if (status === UserStatus.ACTIVE) {
    return "border-emerald-500/18 bg-emerald-500/14 text-emerald-200";
  }

  if (status === UserStatus.SUSPENDED) {
    return "border-rose-500/18 bg-rose-500/14 text-rose-200";
  }

  return "border-slate-500/18 bg-slate-500/10 text-slate-300";
}

function userPageHref(filters: UserFilters, page: number) {
  const params = new URLSearchParams();

  if (filters.query) {
    params.set("q", filters.query);
  }

  if (filters.role) {
    params.set("role", filters.role);
  }

  if (filters.status) {
    params.set("status", filters.status);
  }

  if (filters.faculty) {
    params.set("faculty", filters.faculty);
  }

  if (page > 1) {
    params.set("page", page.toString());
  }

  const query = params.toString();

  return query ? `/admin/users?${query}` : "/admin/users";
}

function userFilterHref(
  filters: UserFilters,
  key: UserFilterKey,
  value: string | null,
) {
  return userPageHref({ ...filters, [key]: value, page: 1 }, 1);
}

function getPaginationItems(currentPage: number, totalPages: number) {
  const pages = new Set([1, totalPages]);

  for (let page = currentPage - 1; page <= currentPage + 1; page += 1) {
    if (page >= 1 && page <= totalPages) {
      pages.add(page);
    }
  }

  const sortedPages = Array.from(pages).sort((a, b) => a - b);
  const items: Array<number | "..."> = [];

  sortedPages.forEach((page, index) => {
    const previousPage = sortedPages[index - 1];

    if (previousPage && page - previousPage > 1) {
      items.push("...");
    }

    items.push(page);
  });

  return items;
}

async function getAdminUsersPageData({
  facultyCode,
  page,
  role,
  searchQuery,
  status,
}: {
  facultyCode: string | null;
  page: number;
  role: string | null;
  searchQuery: string | null;
  status: string | null;
}) {
  const normalizedFacultyCode = normalizeCode(facultyCode);
  const normalizedQuery = searchQuery?.trim() || null;
  const normalizedRole = normalizeUserRole(role);
  const normalizedStatus = normalizeUserStatus(status);
  const currentPage = Math.max(1, page);
  const skip = (currentPage - 1) * adminTablePageSize;
  const userWhere: Prisma.UserWhereInput = {
    deletedAt: null,
    ...(normalizedRole ? { role: normalizedRole } : {}),
    ...(normalizedStatus ? { status: normalizedStatus } : {}),
    ...(normalizedFacultyCode
      ? {
          studentProfile: {
            faculty: { code: normalizedFacultyCode },
          },
        }
      : {}),
    ...(normalizedQuery
      ? {
          OR: [
            { email: { contains: normalizedQuery, mode: "insensitive" } },
            { firstName: { contains: normalizedQuery, mode: "insensitive" } },
            { lastName: { contains: normalizedQuery, mode: "insensitive" } },
            { username: { contains: normalizedQuery, mode: "insensitive" } },
            {
              studentProfile: {
                matricNumber: { contains: normalizedQuery, mode: "insensitive" },
              },
            },
            {
              studentProfile: {
                faculty: {
                  name: { contains: normalizedQuery, mode: "insensitive" },
                },
              },
            },
            {
              studentProfile: {
                department: {
                  name: { contains: normalizedQuery, mode: "insensitive" },
                },
              },
            },
          ],
        }
      : {}),
  };

  const [
    users,
    filteredUsers,
    facultyOptions,
    totalUsers,
    totalStudents,
    totalVerifiedUsers,
    suspendedUsers,
    deactivatedUsers,
  ] = await Promise.all([
    prisma.user.findMany({
      where: userWhere,
      orderBy: [{ createdAt: "desc" }],
      skip,
      take: adminTablePageSize,
      include: {
        studentProfile: {
          select: {
            department: { select: { name: true } },
            faculty: { select: { code: true, name: true } },
            level: { select: { name: true } },
            matricNumber: true,
          },
        },
      },
    }),
    prisma.user.count({ where: userWhere }),
    prisma.faculty.findMany({
      where: { deletedAt: null, studentProfiles: { some: {} } },
      orderBy: { name: "asc" },
      select: { code: true, name: true },
    }),
    prisma.user.count({ where: { deletedAt: null } }),
    prisma.user.count({ where: { deletedAt: null, role: UserRole.STUDENT } }),
    countApprovedVerifiedUsers(),
    prisma.user.count({
      where: { deletedAt: null, status: UserStatus.SUSPENDED },
    }),
    prisma.user.count({
      where: { deletedAt: null, status: UserStatus.DEACTIVATED },
    }),
  ]);

  const filters: UserFilters = {
    faculty: normalizedFacultyCode,
    page: currentPage,
    query: normalizedQuery,
    role: normalizedRole,
    status: normalizedStatus,
  };
  const pagination = {
    currentPage,
    hasNextPage: currentPage * adminTablePageSize < filteredUsers,
    hasPreviousPage: currentPage > 1,
    totalPages: Math.max(1, Math.ceil(filteredUsers / adminTablePageSize)),
  };
  const uniqueFacultyOptions = Array.from(
    new Map(facultyOptions.map((faculty) => [faculty.code, faculty])).values(),
  );
  const filterOptions = {
    faculties: [
      { key: "all-faculties", label: "All Faculties", value: null },
      ...uniqueFacultyOptions.map((faculty) => ({
        key: faculty.code,
        label: faculty.name,
        value: faculty.code,
      })),
    ] satisfies UserFilterOption[],
    roles: [
      { key: "all-roles", label: "All Roles", value: null },
      ...Object.values(UserRole).map((value) => ({
        key: value,
        label: formatEnumLabel(value),
        value,
      })),
    ] satisfies UserFilterOption[],
    statuses: [
      { key: "all-statuses", label: "All Status", value: null },
      ...Object.values(UserStatus).map((value) => ({
        key: value,
        label: formatEnumLabel(value),
        value,
      })),
    ] satisfies UserFilterOption[],
  };
  const userIds = users.map((user) => user.id);
  const [verifiedUserIds, profileImageUrls] = await Promise.all([
    getApprovedVerificationUserIds(userIds),
    getLatestProfileImageUrls(userIds),
  ]);

  return {
    filterOptions,
    filters,
    pagination,
    rows: users.map((user, index) => {
      const name = formatUserName(user);

      return {
        avatarTone: getAvatarTone(index),
        email: user.email,
        faculty: user.studentProfile?.faculty?.name ?? "Unassigned",
        id: user.id,
        imageUrl: getResolvedProfileImageUrl({
          fallbackUrl: user.imageUrl,
          latestImageUrls: profileImageUrls,
          userId: user.id,
        }),
        joined: dateFormatter.format(user.createdAt),
        name,
        role: formatEnumLabel(user.role),
        roleTone: getRoleTone(user.role),
        status: formatEnumLabel(user.status),
        statusValue: user.status,
        statusTone: getStatusTone(user.status),
        studentVerified: verifiedUserIds.has(user.id),
        canVerifyStudent: user.role === UserRole.STUDENT && Boolean(user.studentProfile),
        unit:
          user.studentProfile?.department?.name ??
          user.studentProfile?.level?.name ??
          user.studentProfile?.matricNumber ??
          "No profile metadata",
      };
    }),
    stats: [
      {
        label: "Total Users",
        value: formatNumber(totalUsers),
        delta: formatNumber(filteredUsers),
        up: true,
        sub: "matching current view",
        icon: Users,
        iconBg: "bg-violet-500/10 border-violet-500/20 text-violet-300",
      },
      {
        label: "Students",
        value: formatNumber(totalStudents),
        delta: formatPercent(totalStudents, totalUsers),
        up: true,
        sub: "student accounts",
        icon: GraduationCap,
        iconBg: "bg-emerald-500/10 border-emerald-500/20 text-emerald-300",
      },
      {
        label: "Verified",
        value: formatNumber(totalVerifiedUsers),
        delta: formatPercent(totalVerifiedUsers, totalUsers),
        up: true,
        sub: "approved students",
        icon: ShieldCheck,
        iconBg: "bg-blue-500/10 border-blue-500/20 text-blue-300",
      },
      {
        label: "Suspended",
        value: formatNumber(suspendedUsers),
        delta: formatPercent(suspendedUsers, totalUsers),
        up: suspendedUsers === 0,
        sub: "access paused",
        icon: UserRoundX,
        iconBg: "bg-rose-500/10 border-rose-500/20 text-rose-300",
      },
      {
        label: "Deactivated",
        value: formatNumber(deactivatedUsers),
        delta: formatPercent(deactivatedUsers, totalUsers),
        up: deactivatedUsers === 0,
        sub: "closed accounts",
        icon: UserRoundX,
        iconBg: "bg-slate-500/10 border-slate-500/20 text-slate-300",
      },
    ],
  };
}

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams: Promise<{
    faculty?: string | string[];
    page?: string | string[];
    q?: string | string[];
    role?: string | string[];
    status?: string | string[];
  }>;
}) {
  const query = await searchParams;
  const { filterOptions, filters, pagination, rows, stats } =
    await getAdminUsersPageData({
      facultyCode: getSearchParamValue(query.faculty),
      page: getSearchParamNumber(query.page),
      role: getSearchParamValue(query.role),
      searchQuery: getSearchParamValue(query.q),
      status: getSearchParamValue(query.status),
    });
  const selectedFacultyLabel =
    filterOptions.faculties.find((option) => option.value === filters.faculty)
      ?.label ?? "All Faculties";
  const selectedRoleLabel =
    filterOptions.roles.find((option) => option.value === filters.role)
      ?.label ?? "All Roles";
  const selectedStatusLabel =
    filterOptions.statuses.find((option) => option.value === filters.status)
      ?.label ?? "All Status";
  const paginationItems = getPaginationItems(
    pagination.currentPage,
    pagination.totalPages,
  );
  const roleFilterOptions = filterOptions.roles.map((option) => ({
    href: userFilterHref(filters, "role", option.value),
    key: option.key,
    label: option.label,
    selected: filters.role === option.value,
    value: option.value ?? "all",
  }));
  const statusFilterOptions = filterOptions.statuses.map((option) => ({
    href: userFilterHref(filters, "status", option.value),
    key: option.key,
    label: option.label,
    selected: filters.status === option.value,
    value: option.value ?? "all",
  }));
  const facultyFilterOptions = filterOptions.faculties.map((option) => ({
    href: userFilterHref(filters, "faculty", option.value),
    key: option.key,
    label: option.label,
    selected: filters.faculty === option.value,
    value: option.value ?? "all",
  }));

  return (
    <div className="mx-auto w-full max-w-[1240px] space-y-4">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-[24px] font-semibold tracking-[-0.03em] text-slate-50">
            Users
          </h1>
          <p className="mt-1.5 text-[13px] text-slate-400">
            Manage and monitor all platform users.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button className="inline-flex h-10 items-center gap-2 rounded-[11px] border border-[#25314d] bg-[#0b1120] px-4 text-[13px] font-medium text-slate-100 transition hover:border-indigo-500/25 hover:bg-[#10172a]">
            <Download size={14} />
            Export Users
          </button>
        </div>
      </div>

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

              <div className="mt-2 flex items-end justify-between gap-2">
                <h3 className="text-[20px] font-semibold leading-none tracking-[-0.04em] text-slate-50">
                  {stat.value}
                </h3>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[9.5px] font-semibold ${
                    stat.up
                      ? "bg-emerald-500/10 text-emerald-300"
                      : "bg-rose-500/10 text-rose-300"
                  }`}
                >
                  {stat.up ? (
                    <TrendingUp className="h-2.5 w-2.5" />
                  ) : (
                    <TrendingDown className="h-2.5 w-2.5" />
                  )}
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
              action="/admin/users"
              className="flex h-9 min-w-0 items-center gap-2 rounded-[10px] border border-[#25314d] bg-[#0b1120] px-3 sm:w-[320px] lg:w-[420px]"
            >
              {filters.role ? (
                <input type="hidden" name="role" value={filters.role} />
              ) : null}
              {filters.status ? (
                <input type="hidden" name="status" value={filters.status} />
              ) : null}
              {filters.faculty ? (
                <input type="hidden" name="faculty" value={filters.faculty} />
              ) : null}
              <button
                type="submit"
                className="shrink-0 text-slate-500 transition hover:text-slate-300"
                aria-label="Search users"
              >
                <Search size={15} />
              </button>
              <input
                name="q"
                defaultValue={filters.query ?? ""}
                placeholder="Search users..."
                className="w-full border-none bg-transparent text-[12px] text-slate-100 outline-none placeholder:text-slate-500"
              />
            </form>

            <div className="flex flex-wrap gap-2">
              <AdminUsersSelectFilter
                label={selectedRoleLabel}
                options={roleFilterOptions}
              />
              <AdminUsersSelectFilter
                label={selectedStatusLabel}
                options={statusFilterOptions}
              />
              <AdminUsersSelectFilter
                label={selectedFacultyLabel}
                options={facultyFilterOptions}
              />
            </div>
          </div>
        </div>

        <div className="no-scrollbar overflow-x-auto">
          <table className="w-full min-w-[900px] border-collapse">
            <thead>
              <tr className="bg-[#0f1629]">
                <th className="w-[34%] border-b border-[#1a2238] px-4 py-3 text-left text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  User
                </th>
                <th className="w-[16%] border-b border-[#1a2238] px-3 py-3 text-left text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Role
                </th>
                <th className="w-[22%] border-b border-[#1a2238] px-3 py-3 text-left text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Faculty
                </th>
                <th className="w-[14%] border-b border-[#1a2238] px-3 py-3 text-left text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Joined
                </th>
                <th className="w-[14%] border-b border-[#1a2238] px-3 py-3 text-left text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Status
                </th>
                <th className="w-[12%] border-b border-[#1a2238] px-4 py-3 text-center text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Actions
                </th>
              </tr>
            </thead>

            <tbody>
              {rows.length > 0 ? (
                rows.map((user) => (
                  <tr
                    key={user.id}
                    className="border-b border-[#1a2238] transition hover:bg-white/[0.015] last:border-b-0"
                  >
                    <td className="px-4 py-3.5">
                      <div className="flex min-w-0 items-center gap-3">
                        {user.imageUrl ? (
                          <Image
                            src={user.imageUrl}
                            alt={`${user.name} profile image`}
                            width={36}
                            height={36}
                            className="h-9 w-9 shrink-0 rounded-full object-cover ring-1 ring-white/10"
                            unoptimized
                          />
                        ) : (
                          <div
                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold ${user.avatarTone}`}
                          >
                            {initials(user.name)}
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="truncate text-[12.5px] font-medium text-slate-100">
                            {user.name}
                          </div>
                          <div className="mt-0.5 truncate text-[10.5px] text-slate-500">
                            {user.email}
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="px-3 py-3.5">
                      <span
                        className={`inline-flex max-w-full items-center truncate rounded-full border px-2.5 py-0.5 text-[10.5px] ${user.roleTone}`}
                      >
                        {user.role}
                      </span>
                    </td>

                    <td className="px-3 py-3.5">
                      <div className="text-[12.5px] font-medium text-slate-100">
                        {user.faculty}
                      </div>
                      <div className="mt-0.5 text-[10.5px] text-slate-500">
                        {user.unit}
                      </div>
                    </td>

                    <td className="px-3 py-3.5 text-[12px] text-slate-400">
                      {user.joined}
                    </td>

                    <td className="px-3 py-3.5">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-[10.5px] ${user.statusTone}`}
                      >
                        {user.status}
                      </span>
                    </td>

                    <td className="px-4 py-3.5">
                      <AdminUserRowActions
                        canVerifyStudent={user.canVerifyStudent}
                        studentVerified={user.studentVerified}
                        userId={user.id}
                        userName={user.name}
                        userStatus={user.statusValue}
                      />
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-10 text-center text-[12px] text-slate-500"
                  >
                    No users match those filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <div className="flex justify-center rounded-[18px] border border-[#1c2740] bg-[#0d1326] px-4 py-3 shadow-[0_12px_30px_rgba(0,0,0,0.16)]">
        <div className="flex items-center gap-2">
          <Link
            href={
              pagination.hasPreviousPage
                ? userPageHref(filters, pagination.currentPage - 1)
                : userPageHref(filters, pagination.currentPage)
            }
            aria-disabled={!pagination.hasPreviousPage}
            className={`inline-flex h-8 w-8 items-center justify-center rounded-[10px] border border-[#25314d] bg-[#0b1120] transition ${
              pagination.hasPreviousPage
                ? "text-slate-400 hover:border-indigo-500/25 hover:text-indigo-300"
                : "pointer-events-none text-slate-700"
            }`}
          >
            <ChevronLeft size={14} />
          </Link>
          {paginationItems.map((item, index) =>
            item === "..." ? (
              <span
                key={`gap-${index}`}
                className="inline-flex h-8 w-8 items-center justify-center text-[12px] font-medium text-slate-600"
              >
                ...
              </span>
            ) : (
              <Link
                key={item}
                href={userPageHref(filters, item)}
                aria-current={
                  item === pagination.currentPage ? "page" : undefined
                }
                className={`inline-flex h-8 min-w-8 items-center justify-center rounded-[10px] border px-2 text-[12px] font-medium transition ${
                  item === pagination.currentPage
                    ? "border-indigo-500/20 bg-gradient-to-br from-indigo-500 to-indigo-700 text-white shadow-[0_12px_24px_rgba(79,70,229,0.16)]"
                    : "border-[#25314d] bg-[#0b1120] text-slate-400 hover:border-indigo-500/25 hover:text-indigo-300"
                }`}
              >
                {item}
              </Link>
            ),
          )}
          <Link
            href={
              pagination.hasNextPage
                ? userPageHref(filters, pagination.currentPage + 1)
                : userPageHref(filters, pagination.currentPage)
            }
            aria-disabled={!pagination.hasNextPage}
            className={`inline-flex h-8 w-8 items-center justify-center rounded-[10px] border border-[#25314d] bg-[#0b1120] transition ${
              pagination.hasNextPage
                ? "text-slate-400 hover:border-indigo-500/25 hover:text-indigo-300"
                : "pointer-events-none text-slate-700"
            }`}
          >
            <ChevronRight size={14} />
          </Link>
        </div>
      </div>
    </div>
  );
}


