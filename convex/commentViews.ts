import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

export const getSummary = query({
  args: {
    commentId: v.id("comments"),
    userId: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const views = await ctx.db
      .query("commentViews")
      .withIndex("by_comment", (q) => q.eq("commentId", args.commentId))
      .collect();

    return {
      count: views.length,
      viewerViewed: args.userId
        ? views.some((view) => view.userId === args.userId)
        : false,
    };
  },
});

export const trackViews = mutation({
  args: {
    commentIds: v.array(v.id("comments")),
    userId: v.string(),
  },
  handler: async (ctx, args) => {
    for (const commentId of args.commentIds) {
      const existing = await ctx.db
        .query("commentViews")
        .withIndex("by_comment_user", (q) =>
          q.eq("commentId", commentId).eq("userId", args.userId),
        )
        .first();

      if (!existing) {
        await ctx.db.insert("commentViews", {
          commentId,
          userId: args.userId,
          createdAt: Date.now(),
        });
      }
    }

    return { success: true };
  },
});
