import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { paginationOptsValidator } from "convex/server";
import type { Doc, Id } from "./_generated/dataModel";

const postgresId = v.string();

/**
 * Finds an existing direct (1:1) conversation between the two users, or
 * creates one. "Direct" conversations are deliberately not indexed by a
 * (userA, userB) key — Convex has no composite/OR index for that shape —
 * so this walks the requesting user's own conversations (bounded, a single
 * person's conversation count) rather than scanning the whole table.
 */
export const getOrCreateDirect = mutation({
  args: {
    userId: postgresId,
    clerkUserId: v.optional(v.string()),
    otherUserId: postgresId,
  },
  handler: async (ctx, args) => {
    if (args.userId === args.otherUserId) {
      throw new Error("Cannot start a conversation with yourself.");
    }

    const myMemberships = await ctx.db
      .query("conversationMembers")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .filter((q) => q.eq(q.field("leftAt"), undefined))
      .collect();

    for (const membership of myMemberships) {
      const conversation = await ctx.db.get(membership.conversationId);
      if (!conversation || conversation.type !== "direct") continue;

      const otherMembership = await ctx.db
        .query("conversationMembers")
        .withIndex("by_conversation_user", (q) =>
          q.eq("conversationId", membership.conversationId).eq("userId", args.otherUserId),
        )
        .first();

      if (otherMembership && !otherMembership.leftAt) {
        return { conversationId: membership.conversationId, created: false };
      }
    }

    const now = Date.now();
    const conversationId = await ctx.db.insert("conversations", {
      type: "direct",
      createdByUserId: args.userId,
      createdAt: now,
      updatedAt: now,
    });

    await ctx.db.insert("conversationMembers", {
      conversationId,
      userId: args.userId,
      clerkUserId: args.clerkUserId,
      role: "owner",
      joinedAt: now,
    });
    await ctx.db.insert("conversationMembers", {
      conversationId,
      userId: args.otherUserId,
      role: "member",
      joinedAt: now,
    });

    return { conversationId, created: true };
  },
});

export const listForUser = query({
  args: {
    userId: postgresId,
  },
  handler: async (ctx, args) => {
    const memberships = await ctx.db
      .query("conversationMembers")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .filter((q) => q.eq(q.field("leftAt"), undefined))
      .collect();

    const results = [];
    for (const membership of memberships) {
      const conversation = await ctx.db.get(membership.conversationId);
      if (!conversation) continue;

      const allMembers = await ctx.db
        .query("conversationMembers")
        .withIndex("by_conversation", (q) => q.eq("conversationId", membership.conversationId))
        .collect();

      const lastMessage = await ctx.db
        .query("chatMessages")
        .withIndex("by_conversation_created", (q) => q.eq("conversationId", membership.conversationId))
        .order("desc")
        .first();

      const unreadCount = await countUnread(ctx, membership.conversationId, membership.lastReadAt, args.userId);

      results.push({
        conversation,
        membership,
        otherMembers: allMembers.filter((m) => m.userId !== args.userId && !m.leftAt),
        lastMessage,
        unreadCount,
      });
    }

    results.sort((a, b) => (b.conversation.lastMessageAt ?? b.conversation.createdAt) - (a.conversation.lastMessageAt ?? a.conversation.createdAt));
    return results;
  },
});

export const getMembers = query({
  args: {
    conversationId: v.id("conversations"),
  },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("conversationMembers")
      .withIndex("by_conversation", (q) => q.eq("conversationId", args.conversationId))
      .collect();
  },
});

export const markRead = mutation({
  args: {
    conversationId: v.id("conversations"),
    userId: postgresId,
  },
  handler: async (ctx, args) => {
    const membership = await ctx.db
      .query("conversationMembers")
      .withIndex("by_conversation_user", (q) => q.eq("conversationId", args.conversationId).eq("userId", args.userId))
      .first();

    if (!membership) throw new Error("Not a member of this conversation.");

    await ctx.db.patch(membership._id, { lastReadAt: Date.now() });
    return { success: true };
  },
});

export const setMuted = mutation({
  args: {
    conversationId: v.id("conversations"),
    userId: postgresId,
    muted: v.boolean(),
  },
  handler: async (ctx, args) => {
    const membership = await ctx.db
      .query("conversationMembers")
      .withIndex("by_conversation_user", (q) => q.eq("conversationId", args.conversationId).eq("userId", args.userId))
      .first();

    if (!membership) throw new Error("Not a member of this conversation.");

    // Far-future timestamp rather than a boolean — matches the schema's
    // mutedUntil field, which is designed for "mute for N hours" later too.
    await ctx.db.patch(membership._id, { mutedUntil: args.muted ? 8640000000000000 : undefined });
    return { success: true };
  },
});

async function countUnread(
  ctx: { db: any },
  conversationId: Id<"conversations">,
  lastReadAt: number | undefined,
  userId: string,
) {
  const messages = await ctx.db
    .query("chatMessages")
    .withIndex("by_conversation_created", (q: any) => q.eq("conversationId", conversationId))
    .order("desc")
    .take(200);

  return messages.filter(
    (m: Doc<"chatMessages">) => m.senderUserId !== userId && (!lastReadAt || m.createdAt > lastReadAt),
  ).length;
}
