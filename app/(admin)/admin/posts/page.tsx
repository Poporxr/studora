import Link from "next/link";
import { FileQuestion, ListChecks, MessageSquareText, Search } from "lucide-react";

import { PostKind, ResourceStatus, type Prisma } from "@/app/generated/prisma/client";
import prisma from "@/lib/prisma";

export const dynamic = "force-dynamic";

const socialKinds = [PostKind.TEXT, PostKind.POLL, PostKind.QUIZ];
const formatLabel = (value: string) => value.toLowerCase().split("_").map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join(" ");
const statusTone = (status: ResourceStatus) => status === ResourceStatus.APPROVED ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-200" : status === ResourceStatus.REJECTED ? "border-rose-500/20 bg-rose-500/10 text-rose-200" : "border-amber-500/20 bg-amber-500/10 text-amber-200";

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function AdminPostsPage({ searchParams }: { searchParams: Promise<{ kind?: string | string[]; page?: string | string[]; q?: string | string[]; status?: string | string[] }> }) {
  const params = await searchParams;
  const query = first(params.q)?.trim() ?? "";
  const requestedKind = first(params.kind)?.toUpperCase();
  const kind = socialKinds.find((value) => value === requestedKind) ?? null;
  const requestedStatus = first(params.status)?.toUpperCase();
  const status = Object.values(ResourceStatus).find((value) => value === requestedStatus) ?? null;
  const page = Math.max(1, Number(first(params.page)) || 1);
  const pageSize = 20;
  const where: Prisma.ResourceWhereInput = {
    deletedAt: null,
    kind: kind ?? { in: socialKinds },
    ...(status ? { status } : {}),
    ...(query ? { OR: [{ title: { contains: query, mode: "insensitive" } }, { description: { contains: query, mode: "insensitive" } }, { author: { email: { contains: query, mode: "insensitive" } } }] } : {}),
  };
  const [posts, total, approved, pending, rejected] = await Promise.all([
    prisma.resource.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * pageSize, take: pageSize, include: { author: { select: { email: true, firstName: true, lastName: true } }, files: { select: { id: true }, take: 1 } } }),
    prisma.resource.count({ where }),
    prisma.resource.count({ where: { deletedAt: null, kind: { in: socialKinds }, status: ResourceStatus.APPROVED } }),
    prisma.resource.count({ where: { deletedAt: null, kind: { in: socialKinds }, status: ResourceStatus.PENDING_REVIEW } }),
    prisma.resource.count({ where: { deletedAt: null, kind: { in: socialKinds }, status: ResourceStatus.REJECTED } }),
  ]);
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div className="mx-auto w-full max-w-[1480px] space-y-4">
      <div><h1 className="text-[24px] font-semibold text-slate-50">Posts</h1><p className="mt-1.5 text-[13px] text-slate-400">Manage feed posts, polls, quizzes, uploads, and their comments.</p></div>
      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[{ label: "All posts", value: approved + pending + rejected, icon: MessageSquareText }, { label: "Approved", value: approved, icon: ListChecks }, { label: "Pending", value: pending, icon: FileQuestion }, { label: "Rejected", value: rejected, icon: FileQuestion }].map(({ icon: Icon, label, value }) => <div key={label} className="rounded-[14px] border border-[#1c2740] bg-[#0d1326] p-4"><div className="flex items-center justify-between text-[10.5px] uppercase text-slate-500"><span>{label}</span><Icon size={15} /></div><p className="mt-3 text-[23px] font-semibold text-slate-50">{value}</p></div>)}
      </section>
      <section className="overflow-hidden rounded-[16px] border border-[#1c2740] bg-[#0d1326]">
        <form className="flex flex-col gap-2 border-b border-[#1c2740] p-3 sm:flex-row">
          <label className="flex h-10 flex-1 items-center gap-2 rounded-[10px] border border-[#25314d] bg-[#080d1a] px-3"><Search size={14} className="text-slate-500" /><input name="q" defaultValue={query} placeholder="Search posts or authors" className="w-full bg-transparent text-[12.5px] text-slate-100 outline-none placeholder:text-slate-600" /></label>
          <select name="kind" defaultValue={kind ?? ""} className="h-10 rounded-[10px] border border-[#25314d] bg-[#080d1a] px-3 text-[12px] text-slate-200"><option value="">All types</option>{socialKinds.map((value) => <option key={value} value={value}>{formatLabel(value)}</option>)}</select>
          <select name="status" defaultValue={status ?? ""} className="h-10 rounded-[10px] border border-[#25314d] bg-[#080d1a] px-3 text-[12px] text-slate-200"><option value="">All statuses</option>{Object.values(ResourceStatus).map((value) => <option key={value} value={value}>{formatLabel(value)}</option>)}</select>
          <button className="h-10 rounded-[10px] bg-indigo-600 px-4 text-[12px] font-semibold text-white">Apply</button>
        </form>
        <div className="overflow-x-auto"><table className="w-full min-w-[900px] text-left"><thead className="border-b border-[#1c2740] text-[10.5px] uppercase text-slate-500"><tr><th className="px-4 py-3">Post</th><th className="px-4 py-3">Type</th><th className="px-4 py-3">Author</th><th className="px-4 py-3">Engagement</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Created</th></tr></thead><tbody className="divide-y divide-[#1a2238]">{posts.map((post) => {
          const author = post.author ? [post.author.firstName, post.author.lastName].filter(Boolean).join(" ") || post.author.email : "Unknown user";
          return <tr key={post.id} className="transition hover:bg-white/[0.025]"><td className="p-0"><Link href={`/admin/posts/${post.id}`} className="block px-4 py-3"><p className="max-w-[360px] truncate text-[13px] font-semibold text-slate-100">{post.title}</p><p className="mt-1 text-[10.5px] text-slate-500">{post.files.length > 0 ? "Includes upload" : "Text only"}</p></Link></td><td className="px-4 py-3 text-[12px] text-slate-300">{formatLabel(post.kind)}</td><td className="px-4 py-3 text-[12px] text-slate-300">{author}</td><td className="px-4 py-3 text-[11.5px] text-slate-400">{post.reactionCount} reactions / {post.commentCount} comments</td><td className="px-4 py-3"><span className={`rounded-full border px-2 py-1 text-[10px] font-semibold ${statusTone(post.status)}`}>{formatLabel(post.status)}</span></td><td className="px-4 py-3 text-[11px] text-slate-500">{new Intl.DateTimeFormat("en-US", { dateStyle: "medium" }).format(post.createdAt)}</td></tr>;
        })}</tbody></table></div>
        {posts.length === 0 ? <p className="px-4 py-10 text-center text-[12px] text-slate-500">No posts match these filters.</p> : null}
      </section>
      <div className="flex items-center justify-between text-[11.5px] text-slate-500"><span>Page {page} of {totalPages}</span><div className="flex gap-2">{page > 1 ? <Link href={`?page=${page - 1}&q=${encodeURIComponent(query)}&kind=${kind ?? ""}&status=${status ?? ""}`} className="rounded-[9px] border border-[#25314d] px-3 py-2 text-slate-200">Previous</Link> : null}{page < totalPages ? <Link href={`?page=${page + 1}&q=${encodeURIComponent(query)}&kind=${kind ?? ""}&status=${status ?? ""}`} className="rounded-[9px] border border-[#25314d] px-3 py-2 text-slate-200">Next</Link> : null}</div></div>
    </div>
  );
}
