import { ConvexHttpClient } from "convex/browser";
import { MessageCircle } from "lucide-react";

import { api } from "@/convex/_generated/api";
import prisma from "@/lib/prisma";
import { AdminCommentActions } from "./AdminCommentActions";

function getConvexClient() {
  const url = process.env.NEXT_PUBLIC_CONVEX_URL ?? process.env.CONVEX_URL;
  return url ? new ConvexHttpClient(url) : null;
}

function userName(user: { email: string; firstName: string | null; lastName: string | null } | undefined) {
  if (!user) return "Unknown user";
  return [user.firstName, user.lastName].filter(Boolean).join(" ") || user.email;
}

export async function AdminCommentsPanel({ resourceId }: { resourceId: string }) {
  const convex = getConvexClient();
  const comments = convex ? await convex.query(api.comments.listByResource, { limit: 200, resourceId }) : [];
  const authorIds = [...new Set(comments.map((comment) => comment.authorUserId))];
  const authors = authorIds.length > 0 ? await prisma.user.findMany({ where: { id: { in: authorIds } }, select: { email: true, firstName: true, id: true, lastName: true } }) : [];
  const authorById = new Map(authors.map((author) => [author.id, author]));

  return (
    <section className="rounded-[16px] border border-[#1c2740] bg-[#0d1326] p-4">
      <div className="flex items-center justify-between gap-3"><div className="flex items-center gap-2"><MessageCircle size={16} className="text-indigo-300" /><h2 className="text-[15px] font-semibold text-slate-50">Comments</h2></div><span className="text-[11px] text-slate-500">{comments.length} visible</span></div>
      {!convex ? <p className="mt-3 text-[12px] text-amber-300">Convex is not configured, so comments cannot be loaded.</p> : comments.length === 0 ? <p className="mt-3 text-[12.5px] text-slate-500">No visible comments on this content.</p> : (
        <div className="mt-3 divide-y divide-[#1a2238]">
          {comments.map((comment) => (
            <article key={comment._id} className={`py-3 ${comment.parentCommentId ? "ml-6 border-l border-[#25314d] pl-3" : ""}`}>
              <div className="flex flex-wrap items-center justify-between gap-2"><p className="text-[12.5px] font-semibold text-slate-100">{userName(authorById.get(comment.authorUserId))}</p><time className="text-[10.5px] text-slate-500">{new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short" }).format(new Date(comment.createdAt))}</time></div>
              <p className="mt-1 whitespace-pre-wrap text-[12.5px] leading-5 text-slate-300">{comment.body}</p>
              <AdminCommentActions commentId={comment._id} resourceId={resourceId} />
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
