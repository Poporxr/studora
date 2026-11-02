import Image from "next/image";
import Link from "next/link";
import { FileText } from "lucide-react";
import type { StudentCourseResource } from "./student-course-data";
import { StudentResourceQuickActions } from "./student-resource-quick-actions";
export function StudentCourseResourceCard({ resource }: { resource: StudentCourseResource }) {
 const href = resource.fileUrl ? `/student/home?document=${resource.id}` : `/student/post/${resource.id}`;
 return <article className="flex min-w-0 max-w-full items-start gap-3 rounded-[4px] border border-[var(--student-border)] bg-[var(--student-surface)] p-3"><Link href={href} aria-label={`Open ${resource.title}`} className="relative flex h-[132px] w-[94px] shrink-0 items-center justify-center overflow-hidden rounded-[4px] border border-[var(--student-border)] bg-[var(--student-surface-alt)]">{resource.thumbnailUrl ? <Image src={resource.thumbnailUrl} alt="" fill sizes="94px" unoptimized className="object-contain" /> : <FileText size={26} className="text-[var(--student-text-soft)]" />}</Link><div className="flex min-h-[132px] min-w-0 flex-1 flex-col justify-between"><Link href={href}><p className="truncate text-[11px] leading-4 text-[var(--student-text-muted)]">{resource.label}</p><h2 className="mt-1 line-clamp-2 break-words text-[15px] font-bold leading-5">{resource.title}</h2><p className="mt-2 truncate text-xs text-[var(--student-text-muted)]">{resource.author}</p>{resource.pages ? <p className="mt-1 text-[11px] text-[var(--student-text-soft)]">{resource.pages} {resource.pages === 1 ? "page" : "pages"}</p> : null}</Link><StudentResourceQuickActions resourceId={resource.id} title={resource.title} fileUrl={resource.fileUrl} downloadUrl={resource.downloadUrl} isBookmarked={resource.isBookmarked} inlineClip /></div></article>;
}
