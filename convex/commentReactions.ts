import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

export const getSummary = query({
  args: {
    commentId: v.id("comments"),
    userId: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const reactions = await ctx.db
      .query("commentReactions")
      .withIndex("by_comment", (q) => q.eq("commentId", args.commentId))
      .collect();

    return {
      count: reactions.length,
      viewerLiked: args.userId
        ? reactions.some((reaction) => reaction.userId === args.userId)
        : false,
    };
  },
});

export const getSummaryMany = query({
  args: {
    commentIds: v.array(v.id("comments")),
    userId: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const uniqueIds = Array.from(new Set(args.commentIds));
    const summaries: Record<string, { count: number; viewerLiked: boolean }> = {};

    for (const commentId of uniqueIds) {
      const reactions = await ctx.db
        .query("commentReactions")
        .withIndex("by_comment", (q) => q.eq("commentId", commentId))
        .collect();

      summaries[commentId] = {
        count: reactions.length,
        viewerLiked: args.userId ? reactions.some((reaction) => reaction.userId === args.userId) : false,
      };
    }

    return summaries;
  },
});

export const toggleLike = mutation({
  args: {
    clerkUserId: v.optional(v.string()),
    liked: v.optional(v.boolean()),
    commentId: v.id("comments"),
    resourceId: v.string(),
    userId: v.string(),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("commentReactions")
      .withIndex("by_comment_user", (q) =>
        q.eq("commentId", args.commentId).eq("userId", args.userId),
      )
      .first();

    const shouldLike = typeof args.liked === "boolean" ? args.liked : !existing;

    if (existing && !shouldLike) {
      await ctx.db.delete(existing._id);
    } else if (!existing && shouldLike) {
      await ctx.db.insert("commentReactions", {
        clerkUserId: args.clerkUserId,
        createdAt: Date.now(),
        commentId: args.commentId,
        resourceId: args.resourceId,
        type: "like",
        userId: args.userId,
      });
    }

    const reactions = await ctx.db
      .query("commentReactions")
      .withIndex("by_comment", (q) => q.eq("commentId", args.commentId))
      .collect();

    return {
      count: reactions.length,
      liked: shouldLike,
    };
  },
});
