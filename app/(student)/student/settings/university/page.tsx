import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { requireStudentUser } from "@/lib/auth/current-user";
import prisma from "@/lib/prisma";
import { SettingsScreen } from "../_components/settings-screen";
export const dynamic = "force-dynamic";
export default async function UniversitySettings() {
  const user = await requireStudentUser();
  const profile = await prisma.studentProfile.findUnique({ where: { userId: user.id }, select: { university: { select: { name: true } }, department: { select: { name: true } }, level: { select: { name: true } } } });
  const rows = [
    { field: "institution", label: "Institution", description: "The university attached to your academic profile", value: profile?.university?.name },
    { field: "department", label: "Department", description: "Used to match courses and resources", value: profile?.department?.name },
    { field: "level", label: "Level", description: "Your current academic level", value: profile?.level?.name },
  ];
  return <SettingsScreen title="University">{rows.map(row => <div key={row.field} className="!mb-6"><p className="px-4 text-[13px] leading-[18px] text-[var(--student-text-muted)]">{row.description}</p><Link href={`/student/settings/university/${row.field}`} className="mt-2 block overflow-hidden rounded-[26px] border border-[var(--student-border)] bg-[var(--student-surface)] hover:bg-[var(--student-surface-alt)]"><h2 className="flex min-h-14 items-center border-b border-[var(--student-border)] px-5 text-base font-extrabold">{row.label}</h2><div className="flex min-h-[62px] items-center gap-4 px-5"><span className="min-w-0 flex-1 text-[15px] font-semibold text-[var(--student-text-muted)]">{row.value ?? "Not selected"}</span><ChevronRight size={19} /></div></Link></div>)}</SettingsScreen>;
}
