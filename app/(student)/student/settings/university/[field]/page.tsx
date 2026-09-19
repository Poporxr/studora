import { notFound } from "next/navigation";
import { requireStudentUser } from "@/lib/auth/current-user";
import prisma from "@/lib/prisma";
import { AcademicPicker } from "../academic-picker";
import { searchAcademicOptions } from "../actions";
export default async function AcademicPickerPage({ params }: { params: Promise<{ field: string }> }) {
  const { field } = await params;
  if (field !== "institution" && field !== "department" && field !== "level") notFound();
  const user = await requireStudentUser();
  const profile = await prisma.studentProfile.findUnique({ where: { userId: user.id }, select: { university: { select: { id: true, name: true } }, department: { select: { id: true, name: true } }, level: { select: { id: true, name: true } } } });
  const current = field === "institution" ? profile?.university : field === "department" ? profile?.department : profile?.level;
  return <AcademicPicker key={field} field={field} current={current ?? null} initial={await searchAcademicOptions(field)} needsInstitution={field === "department" && !profile?.university} />;
}
