import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { paginationOptsValidator } from "convex/server";

const visibilityStatus = v.union(
  v.literal("visible"),
  v.literal("hidden"),
  v.literal("deleted"),
  v.literal("flagged"),
);

export const listByResource = query({
  args: {
    resourceId: v.string(),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const limit = Math.min(args.limit ?? 100, 200);
    return await ctx.db
      .query("comments")
      .withIndex("by_resource_status_created", (q) =>
        q.eq("resourceId", args.resourceId).eq("status", "visible"),
      )
      .order("desc")
      .take(limit);
  },
});

export const listByResourcePaginated = query({
  args: {
    resourceId: v.string(),
    paginationOpts: paginationOptsValidator,
  },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("comments")
      .withIndex("by_resource_status_created", (q) =>
        q.eq("resourceId", args.resourceId).eq("status", "visible"),
      )
      .order("desc")
      .paginate(args.paginationOpts);
  },
});

export const listByAuthor = query({
  args: {
    authorUserId: v.string(),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const limit = Math.min(args.limit ?? 100, 200);
    return await ctx.db
      .query("comments")
      .withIndex("by_author_created", (q) => q.eq("authorUserId", args.authorUserId))
      .order("desc")
      .take(limit);
  },
});

export const listByAuthorPaginated = query({
  args: {
    authorUserId: v.string(),
    paginationOpts: paginationOptsValidator,
  },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("comments")
      .withIndex("by_author_created", (q) => q.eq("authorUserId", args.authorUserId))
      .order("desc")
      .paginate(args.paginationOpts);
  },
});

export const getById = query({
  args: {
    commentId: v.id("comments"),
  },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.commentId);
  },
});

export const create = mutation({
  args: {
    resourceId: v.string(),
    universityId: v.string(),
    authorUserId: v.string(),
    clerkUserId: v.optional(v.string()),
    parentCommentId: v.optional(v.id("comments")),
    body: v.string(),
    metadata: v.optional(v.any()),
  },
  handler: async (ctx, args) => {
    const now = Date.now();

    return await ctx.db.insert("comments", {
      resourceId: args.resourceId,
      universityId: args.universityId,
      authorUserId: args.authorUserId,
      clerkUserId: args.clerkUserId,
      parentCommentId: args.parentCommentId,
      body: args.body.trim(),
      status: "visible",
      metadata: args.metadata,
      createdAt: now,
      updatedAt: now,
    });
  },
});

export const updateStatus = mutation({
  args: {
    commentId: v.id("comments"),
    status: visibilityStatus,
  },
  handler: async (ctx, args) => {
    const patch =
      args.status === "deleted"
        ? { status: args.status, deletedAt: Date.now(), updatedAt: Date.now() }
        : { status: args.status, updatedAt: Date.now() };

    await ctx.db.patch(args.commentId, patch);
  },
});
