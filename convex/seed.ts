import { v } from "convex/values";
import { mutation } from "./_generated/server";
import type { MutationCtx } from "./_generated/server";

const seedKeyPrefix = "postgres:";

const commentInput = v.object({
  seedKey: v.string(),
  resourceId: v.string(),
  universityId: v.string(),
  authorUserId: v.string(),
  clerkUserId: v.optional(v.string()),
  body: v.string(),
  createdAt: v.number(),
});

const resourceReactionInput = v.object({
  seedKey: v.string(),
  resourceId: v.string(),
  universityId: v.string(),
  userId: v.string(),
  clerkUserId: v.optional(v.string()),
  type: v.union(
    v.literal("like"),
    v.literal("love"),
    v.literal("helpful"),
    v.literal("thanks"),
    v.literal("insightful"),
  ),
  createdAt: v.number(),
});

const repostInput = v.object({
  seedKey: v.string(),
  resourceId: v.string(),
  universityId: v.string(),
  userId: v.string(),
  clerkUserId: v.optional(v.string()),
  note: v.optional(v.string()),
  createdAt: v.number(),
});

const activityInput = v.object({
  seedKey: v.string(),
  userId: v.string(),
  clerkUserId: v.optional(v.string()),
  universityId: v.optional(v.string()),
  resourceId: v.optional(v.string()),
  type: v.string(),
  message: v.optional(v.string()),
  createdAt: v.number(),
});

const notificationInput = v.object({
  seedKey: v.string(),
  postgresNotificationId: v.string(),
  userId: v.string(),
  clerkUserId: v.optional(v.string()),
  title: v.string(),
  body: v.optional(v.string()),
  type: v.string(),
  actionUrl: v.optional(v.string()),
  readAt: v.optional(v.number()),
  createdAt: v.number(),
});

const toolProgressInput = v.object({
  seedKey: v.string(),
  postgresToolSessionId: v.string(),
  userId: v.string(),
  clerkUserId: v.optional(v.string()),
  toolKey: v.string(),
  step: v.string(),
  percent: v.number(),
  status: v.union(
    v.literal("queued"),
    v.literal("running"),
    v.literal("completed"),
    v.literal("failed"),
  ),
  message: v.optional(v.string()),
  createdAt: v.number(),
});

async function replaceBySeedKey(
  ctx: MutationCtx,
  table:
    | "comments"
    | "resourceReactions"
    | "resourceReposts"
    | "activityEvents"
    | "liveNotifications"
    | "toolProgress"
    | "unreadCounts",
  seedKey: string,
) {
  const existing = await ctx.db
    .query(table)
    .withIndex("by_seed_key", (q) => q.eq("seedKey", seedKey))
    .collect();

  for (const doc of existing) {
    await ctx.db.delete(doc._id);
  }
}

export const clearPostgresSeed = mutation({
  args: {},
  handler: async (ctx) => {
    const tables = [
      "comments",
      "resourceReactions",
      "resourceReposts",
      "activityEvents",
      "liveNotifications",
      "toolProgress",
      "unreadCounts",
    ] as const;
    let deleted = 0;

    for (const table of tables) {
      const docs = await ctx.db.query(table).collect();
      for (const doc of docs) {
        if (typeof doc.seedKey === "string" && doc.seedKey.startsWith(seedKeyPrefix)) {
          await ctx.db.delete(doc._id);
          deleted += 1;
        }
      }
    }

    return { deleted };
  },
});

export const seedFromPostgres = mutation({
  args: {
    comments: v.array(commentInput),
    resourceReactions: v.array(resourceReactionInput),
    resourceReposts: v.array(repostInput),
    activityEvents: v.array(activityInput),
    liveNotifications: v.array(notificationInput),
    toolProgress: v.array(toolProgressInput),
    unreadCounts: v.array(
      v.object({
        seedKey: v.string(),
        userId: v.string(),
        clerkUserId: v.optional(v.string()),
        scope: v.union(v.literal("notifications"), v.literal("chat"), v.literal("comments")),
        scopeId: v.optional(v.string()),
        count: v.number(),
        updatedAt: v.number(),
      }),
    ),
  },
  handler: async (ctx, args) => {
    const inserted = {
      comments: 0,
      resourceReactions: 0,
      resourceReposts: 0,
      activityEvents: 0,
      liveNotifications: 0,
      toolProgress: 0,
      unreadCounts: 0,
    };

    for (const comment of args.comments) {
      await replaceBySeedKey(ctx, "comments", comment.seedKey);
      await ctx.db.insert("comments", {
        ...comment,
        status: "visible",
        updatedAt: comment.createdAt,
        metadata: { seedSource: "postgres" },
      });
      inserted.comments += 1;
    }

    for (const reaction of args.resourceReactions) {
      await replaceBySeedKey(ctx, "resourceReactions", reaction.seedKey);
      await ctx.db.insert("resourceReactions", reaction);
      inserted.resourceReactions += 1;
    }

    for (const repost of args.resourceReposts) {
      await replaceBySeedKey(ctx, "resourceReposts", repost.seedKey);
      await ctx.db.insert("resourceReposts", {
        ...repost,
        status: "visible",
      });
      inserted.resourceReposts += 1;
    }

    for (const event of args.activityEvents) {
      await replaceBySeedKey(ctx, "activityEvents", event.seedKey);
      await ctx.db.insert("activityEvents", {
        ...event,
        metadata: { seedSource: "postgres" },
      });
      inserted.activityEvents += 1;
    }

    for (const notification of args.liveNotifications) {
      await replaceBySeedKey(ctx, "liveNotifications", notification.seedKey);
      await ctx.db.insert("liveNotifications", {
        ...notification,
        metadata: { seedSource: "postgres" },
      });
      inserted.liveNotifications += 1;
    }

    for (const progress of args.toolProgress) {
      await replaceBySeedKey(ctx, "toolProgress", progress.seedKey);
      await ctx.db.insert("toolProgress", {
        ...progress,
        updatedAt: progress.createdAt,
      });
      inserted.toolProgress += 1;
    }

    for (const unreadCount of args.unreadCounts) {
      await replaceBySeedKey(ctx, "unreadCounts", unreadCount.seedKey);
      await ctx.db.insert("unreadCounts", unreadCount);
      inserted.unreadCounts += 1;
    }

    return inserted;
  },
});
