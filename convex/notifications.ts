import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

export const listByUser = query({
  args: {
    limit: v.optional(v.number()),
    userId: v.string(),
  },
  handler: async (ctx, args) => {
    const limit = Math.min(args.limit ?? 50, 100);

    return await ctx.db
      .query("liveNotifications")
      .withIndex("by_user_created", (q) => q.eq("userId", args.userId))
      .order("desc")
      .take(limit);
  },
});

export const create = mutation({
  args: {
    actionUrl: v.optional(v.string()),
    body: v.optional(v.string()),
    clerkUserId: v.optional(v.string()),
    metadata: v.optional(v.any()),
    postgresNotificationId: v.optional(v.string()),
    title: v.string(),
    type: v.string(),
    userId: v.string(),
  },
  handler: async (ctx, args) => {
    return await ctx.db.insert("liveNotifications", {
      actionUrl: args.actionUrl,
      body: args.body,
      clerkUserId: args.clerkUserId,
      createdAt: Date.now(),
      metadata: args.metadata,
      postgresNotificationId: args.postgresNotificationId,
      title: args.title,
      type: args.type,
      userId: args.userId,
    });
  },
});

export const markAllAsRead = mutation({
  args: {
    userId: v.string(),
  },
  handler: async (ctx, args) => {
    const unread = await ctx.db
      .query("liveNotifications")
      .withIndex("by_user_read_created", (q) =>
        q.eq("userId", args.userId).eq("readAt", undefined),
      )
      .collect();
    const now = Date.now();

    await Promise.all(
      unread.map((notification) =>
        ctx.db.patch(notification._id, {
          readAt: now,
        }),
      ),
    );
  },
});

export const markAsRead = mutation({
  args: {
    notificationId: v.id("liveNotifications"),
    userId: v.string(),
  },
  handler: async (ctx, args) => {
    const notification = await ctx.db.get(args.notificationId);

    if (!notification || notification.userId !== args.userId || notification.readAt) {
      return;
    }

    await ctx.db.patch(args.notificationId, {
      readAt: Date.now(),
    });
  },
});

export const remove = mutation({
  args: {
    notificationId: v.id("liveNotifications"),
    userId: v.string(),
  },
  handler: async (ctx, args) => {
    const notification = await ctx.db.get(args.notificationId);

    if (!notification || notification.userId !== args.userId) {
      return;
    }

    await ctx.db.delete(args.notificationId);
  },
});
