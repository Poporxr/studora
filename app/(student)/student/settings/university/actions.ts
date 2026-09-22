"use server";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { requireStudentUser } from "@/lib/auth/current-user";
import prisma from "@/lib/prisma";
import { invalidateCacheScopes, rateLimit } from "@/lib/redis";

const fieldSchema = z.enum(["institution", "department", "level"]);
export async function searchAcademicOptions(field: string, query = "", offset = 0) {
  const user = await requireStudentUser();
  fieldSchema.parse(field);
  const q = z.string().max(100).parse(query).trim();
  const skip = z.number().int().min(0).max(10000).parse(offset);
  const limited = await rateLimit({ key: `studora:academic-search:${user.id}`, limit: 90, windowSeconds: 60 });
  if (!limited.allowed) throw new Error("Too many searches. Please wait a moment.");
  const name = q ? { contains: q, mode: "insensitive" as const } : undefined;
  let rows: { id: string; name: string; subtitle?: string }[];
  if (field === "institution") {
    const items = await prisma.institution.findMany({ where: { deletedAt: null, isActive: true, name }, orderBy: [{ name: "asc" }, { id: "asc" }], skip, take: 36, select: { id: true, name: true } });
    rows = items.map(item => ({ id: item.id, name: item.name }));
  } else if (field === "department") {
    if (!user.studentProfile?.universityId) return { rows: [], hasMore: false };
    const offered = await prisma.universityDepartment.findMany({ where: { universityId: user.studentProfile.universityId }, select: { departmentId: true } });
    const items = await prisma.department.findMany({ where: { deletedAt: null, isActive: true, ...(offered.length ? { id: { in: offered.map(item => item.departmentId) } } : {}), ...(q ? { OR: [{ name }, { code: { contains: q, mode: "insensitive" } }] } : {}) }, orderBy: [{ name: "asc" }, { id: "asc" }], skip, take: 36, select: { id: true, name: true, faculty: { select: { name: true } } } });
    rows = items.map(item => ({ id: item.id, name: item.name, subtitle: item.faculty?.name }));
  } else {
    rows = await prisma.academicLevel.findMany({ where: { name }, orderBy: [{ rank: "asc" }, { id: "asc" }], skip, take: 36, select: { id: true, name: true } });
  }
  return { rows: rows.slice(0, 35), hasMore: rows.length > 35 };
}

export async function saveAcademicSelection(field: string, id: string) {
  const user = await requireStudentUser();
  if (!fieldSchema.safeParse(field).success || !z.string().uuid().safeParse(id).success) return { error: "Please choose a valid option." };
  const profile = user.studentProfile;
  if (!profile) return { error: "Student profile not found." };
  try {
    const limited = await rateLimit({ key: `studora:academic-update:${user.id}`, limit: 30, windowSeconds: 60 });
    if (!limited.allowed) return { error: "Too many updates. Please wait a moment." };
    if (field === "institution") {
      const institution = await prisma.institution.findFirst({ where: { id, isActive: true, deletedAt: null }, select: { id: true } });
      if (!institution) return { error: "Please choose a valid university." };
      const term = await prisma.academicTerm.findFirst({ where: { isCurrent: true, universityId: id }, select: { id: true } });
      await prisma.studentProfile.update({ where: { id: profile.id }, data: { universityId: id, currentTermId: term?.id ?? null, ...(id !== profile.universityId ? { departmentId: null, facultyId: null, semester: null } : {}) } });
    } else if (field === "department") {
      if (!profile.universityId) return { error: "Choose a university first." };
      const department = await prisma.department.findFirst({ where: { id, deletedAt: null, isActive: true }, select: { facultyId: true } });
      if (!department) return { error: "Please choose a valid department." };
      await prisma.$transaction(async tx => {
        await tx.universityDepartment.upsert({ where: { universityId_departmentId: { universityId: profile.universityId, departmentId: id } }, create: { universityId: profile.universityId, departmentId: id }, update: {} });
        await tx.studentProfile.update({ where: { id: profile.id }, data: { departmentId: id, facultyId: department.facultyId } });
      });
    } else {
      const level = await prisma.academicLevel.findUnique({ where: { id }, select: { id: true } });
      if (!level) return { error: "Please choose a valid level." };
      await prisma.studentProfile.update({ where: { id: profile.id }, data: { levelId: id } });
    }
    await invalidateCacheScopes(["student-home", "student-search", "student-post", "student-resource"]);
    revalidatePath("/student", "layout");
    return {
      error: null,
      nextPath: field === "institution" && id !== profile.universityId
        ? "/student/settings/university/department"
        : "/student/settings/university",
    };
  } catch { return { error: "Couldn't update your academic profile. Please try again." }; }
}
