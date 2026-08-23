import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FileText, MessageCircle, UserRound } from "lucide-react";

import { PostKind } from "@/app/generated/prisma/client";
import prisma from "@/lib/prisma";
import { AdminBackButton } from "../../_components/AdminBackButton";
import { AdminCommentsPanel } from "../../_components/content/AdminCommentsPanel";
import { AdminPostActions } from "../../_components/content/AdminPostActions";

export const dynamic = "force-dynamic";
const socialKinds = [PostKind.TEXT, PostKind.POLL, PostKind.QUIZ];
const label = (value: string) => value.toLowerCase().split("_").map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join(" ");

export default async function AdminPostDetailPage({ params }: { params: Promise<{ postId: string }> }) {
  const { postId } = await params;
  const post = await prisma.resource.findFirst({
    where: { id: postId, kind: { in: socialKinds } },
    include: {
      author: { select: { email: true, firstName: true, id: true, lastName: true, status: true, username: true } },
      files: { orderBy: { sortOrder: "asc" } },
      moderationLogs: { orderBy: { createdAt: "desc" }, take: 10 },
      pollOptions: { orderBy: { sortOrder: "asc" } },
      quizOptions: { orderBy: { sortOrder: "asc" } },
    },
  });
  if (!post) notFound();
  const authorName = post.author ? [post.author.firstName, post.author.lastName].filter(Boolean).join(" ") || post.author.email : "Unknown user";
  const imageFile = post.files.find((file) => file.mimeType?.startsWith("image/") && file.url);

  return (
    <div className="mx-auto w-full max-w-[1240px] space-y-4">
      <div><AdminBackButton className="mb-3 text-[12px] text-slate-500 hover:text-slate-200" /><div className="flex flex-wrap items-center gap-2"><h1 className="text-[24px] font-semibold text-slate-50">{post.title}</h1><span className="rounded-full border border-indigo-500/20 bg-indigo-500/10 px-2.5 py-1 text-[10px] font-semibold text-indigo-200">{label(post.kind)}</span><span className="rounded-full border border-[#25314d] px-2.5 py-1 text-[10px] text-slate-300">{label(post.status)}</span></div><p className="mt-1.5 text-[12.5px] text-slate-500">Created {new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short" }).format(post.createdAt)}</p></div>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-4">
          <section className="overflow-hidden rounded-[16px] border border-[#1c2740] bg-[#0d1326]">
            {imageFile?.url ? <div className="border-b border-[#1c2740] bg-[#050914]"><Image src={imageFile.url} alt="Post upload" width={1200} height={800} unoptimized className="max-h-[620px] w-full object-contain" /></div> : null}
            <div className="p-4"><div className="flex items-center gap-2 text-[14px] font-semibold text-slate-100"><FileText size={15} /> Post content</div><p className="mt-3 whitespace-pre-wrap text-[13px] leading-6 text-slate-300">{post.description || "No text content."}</p>
              {post.pollOptions.length > 0 ? <div className="mt-4 space-y-2">{post.pollOptions.map((option) => <div key={option.id} className="rounded-[10px] border border-[#25314d] bg-[#080d1a] px-3 py-2 text-[12.5px] text-slate-200">{option.text}</div>)}</div> : null}
              {post.quizOptions.length > 0 ? <div className="mt-4 space-y-2">{post.quizOptions.map((option) => <div key={option.id} className="flex items-center justify-between rounded-[10px] border border-[#25314d] bg-[#080d1a] px-3 py-2 text-[12.5px] text-slate-200"><span>{option.text}</span>{option.isCorrect ? <span className="text-[10px] font-semibold text-emerald-300">Correct</span> : null}</div>)}</div> : null}
            </div>
          </section>
          <AdminCommentsPanel resourceId={post.id} />
          <section className="rounded-[16px] border border-[#1c2740] bg-[#0d1326] p-4"><div className="flex items-center gap-2 text-[14px] font-semibold text-slate-100"><MessageCircle size={15} /> Moderation history</div>{post.moderationLogs.length > 0 ? <div className="mt-3 space-y-2">{post.moderationLogs.map((event) => <div key={event.id} className="rounded-[10px] border border-[#25314d] bg-[#080d1a] p-3"><p className="text-[12px] font-semibold text-slate-200">{label(event.action)}</p><p className="mt-1 text-[11.5px] text-slate-500">{event.note || "No note"}</p></div>)}</div> : <p className="mt-3 text-[12px] text-slate-500">No moderation history.</p>}</section>
        </div>
        <aside className="space-y-4">
          <section className="rounded-[16px] border border-[#1c2740] bg-[#0d1326] p-4"><div className="flex items-center gap-2 text-[14px] font-semibold text-slate-100"><UserRound size={15} /> Author</div><p className="mt-3 text-[13px] font-semibold text-slate-100">{authorName}</p><p className="mt-1 text-[11px] text-slate-500">{post.author?.email ?? "No account"}</p>{post.author ? <Link href={`/admin/users/${post.author.id}`} className="mt-3 inline-flex h-9 w-full items-center justify-center rounded-[9px] border border-[#25314d] text-[12px] font-semibold text-slate-200">View user</Link> : null}</section>
          <section className="grid grid-cols-2 gap-2 rounded-[16px] border border-[#1c2740] bg-[#0d1326] p-4">{[["Comments", post.commentCount], ["Reactions", post.reactionCount], ["Views", post.viewCount], ["Reposts", post.repostCount]].map(([name, value]) => <div key={name} className="rounded-[10px] border border-[#25314d] bg-[#080d1a] p-3"><p className="text-[10px] uppercase text-slate-500">{name}</p><p className="mt-2 text-[18px] font-semibold text-slate-100">{value}</p></div>)}</section>
          <AdminPostActions resourceId={post.id} />
        </aside>
      </div>
    </div>
  );
}
