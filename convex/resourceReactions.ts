import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

export const getSummary = query({
  args: {
    resourceId: v.string(),
    userId: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const reactions = await ctx.db
      .query("resourceReactions")
      .withIndex("by_resource", (q) => q.eq("resourceId", args.resourceId))
      .collect();

    return {
      count: reactions.length,
      viewerLiked: args.userId
        ? reactions.some((reaction) => reaction.userId === args.userId)
        : false,
    };
  },
});

export const getViewerLikedMany = query({
  args: {
    resourceIds: v.array(v.string()),
    userId: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    if (!args.userId || args.resourceIds.length === 0) {
      return [];
    }

    const uniqueResourceIds = Array.from(new Set(args.resourceIds)).slice(0, 100);
    const likedResourceIds: string[] = [];

    for (const resourceId of uniqueResourceIds) {
      const existing = await ctx.db
        .query("resourceReactions")
        .withIndex("by_resource_user", (q) =>
          q.eq("resourceId", resourceId).eq("userId", args.userId as string),
        )
        .first();

      if (existing) {
        likedResourceIds.push(resourceId);
      }
    }

    return likedResourceIds;
  },
});

export const getSummaryMany = query({
  args: {
    resourceIds: v.array(v.string()),
    userId: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const uniqueIds = Array.from(new Set(args.resourceIds));
    const summaries: Record<string, { count: number; viewerLiked: boolean }> = {};

    for (const resourceId of uniqueIds) {
      const reactions = await ctx.db
        .query("resourceReactions")
        .withIndex("by_resource", (q) => q.eq("resourceId", resourceId))
        .collect();

      summaries[resourceId] = {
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
    resourceId: v.string(),
    universityId: v.string(),
    userId: v.string(),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("resourceReactions")
      .withIndex("by_resource_user", (q) =>
        q.eq("resourceId", args.resourceId).eq("userId", args.userId),
      )
      .first();

    const shouldLike = typeof args.liked === "boolean" ? args.liked : !existing;

    if (existing && !shouldLike) {
      await ctx.db.delete(existing._id);
    } else if (!existing && shouldLike) {
      await ctx.db.insert("resourceReactions", {
        clerkUserId: args.clerkUserId,
        createdAt: Date.now(),
        resourceId: args.resourceId,
        type: "like",
        universityId: args.universityId,
        userId: args.userId,
      });
    }

    const reactions = await ctx.db
      .query("resourceReactions")
      .withIndex("by_resource", (q) => q.eq("resourceId", args.resourceId))
      .collect();

    return {
      count: reactions.length,
      liked: shouldLike,
    };
  },
});
