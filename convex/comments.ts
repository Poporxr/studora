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

/**
 * Live, always-accurate visible-comment count — used where the Postgres
 * `Resource.commentCount` denormalized counter can't be fully trusted (it's
 * only nudged by the specific create/delete code paths that remember to
 * touch it; this reads the real thing instead).
 */
export const getVisibleCommentCount = query({
  args: {
    resourceId: v.string(),
  },
  handler: async (ctx, args) => {
    const comments = await ctx.db
      .query("comments")
      .withIndex("by_resource_status_created", (q) =>
        q.eq("resourceId", args.resourceId).eq("status", "visible"),
      )
      .collect();
    return comments.length;
  },
});

/** Batched form of getVisibleCommentCount — same "don't trust the denormalized Postgres counter" rationale, sized for hydrating a whole feed page in one round trip instead of one Convex call per resource. */
export const getVisibleCommentCountMany = query({
  args: {
    resourceIds: v.array(v.string()),
  },
  handler: async (ctx, args) => {
    const uniqueIds = Array.from(new Set(args.resourceIds));
    const counts: Record<string, number> = {};

    for (const resourceId of uniqueIds) {
      const comments = await ctx.db
        .query("comments")
        .withIndex("by_resource_status_created", (q) =>
          q.eq("resourceId", resourceId).eq("status", "visible"),
        )
        .collect();
      counts[resourceId] = comments.length;
    }

    return counts;
  },
});

/** Reply count per top-level comment — used by the mobile feed's comment cards, which previously always showed "0" regardless of how many replies actually existed. */
export const getReplyCountMany = query({
  args: {
    parentCommentIds: v.array(v.id("comments")),
  },
  handler: async (ctx, args) => {
    const uniqueIds = Array.from(new Set(args.parentCommentIds));
    const counts: Record<string, number> = {};

    for (const parentCommentId of uniqueIds) {
      const replies = await ctx.db
        .query("comments")
        .withIndex("by_parent_created", (q) => q.eq("parentCommentId", parentCommentId))
        .filter((q) => q.eq(q.field("status"), "visible"))
        .collect();
      counts[parentCommentId] = replies.length;
    }

    return counts;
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
