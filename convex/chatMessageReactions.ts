import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

/** One reaction per user per message (tapback-style, matching the mobile UI's single-chip-per-message design) — the most recent reaction across all users is what renders. */
export const getSummaryMany = query({
  args: {
    messageIds: v.array(v.id("chatMessages")),
    userId: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const uniqueIds = Array.from(new Set(args.messageIds));
    const summaries: Record<string, { emoji: string; count: number; mine?: string }> = {};

    for (const messageId of uniqueIds) {
      const reactions = await ctx.db
        .query("chatMessageReactions")
        .withIndex("by_message", (q) => q.eq("messageId", messageId))
        .collect();

      if (reactions.length === 0) continue;

      const latest = reactions.reduce((a, b) => (b.createdAt > a.createdAt ? b : a));
      const mine = args.userId ? reactions.find((r) => r.userId === args.userId)?.emoji : undefined;

      summaries[messageId] = { emoji: latest.emoji, count: reactions.length, mine };
    }

    return summaries;
  },
});

/** Tapping the same emoji again removes it; tapping a different one replaces it — never more than one reaction per user per message. */
export const toggle = mutation({
  args: {
    messageId: v.id("chatMessages"),
    conversationId: v.id("conversations"),
    userId: v.string(),
    clerkUserId: v.optional(v.string()),
    emoji: v.string(),
  },
  handler: async (ctx, args) => {
    const membership = await ctx.db
      .query("conversationMembers")
      .withIndex("by_conversation_user", (q) => q.eq("conversationId", args.conversationId).eq("userId", args.userId))
      .first();
    if (!membership || membership.leftAt) {
      throw new Error("You're not a member of this conversation.");
    }

    const existing = await ctx.db
      .query("chatMessageReactions")
      .withIndex("by_message_user", (q) => q.eq("messageId", args.messageId).eq("userId", args.userId))
      .first();

    if (existing && existing.emoji === args.emoji) {
      await ctx.db.delete(existing._id);
      return { emoji: null };
    }

    if (existing) {
      await ctx.db.delete(existing._id);
    }

    await ctx.db.insert("chatMessageReactions", {
      messageId: args.messageId,
      conversationId: args.conversationId,
      userId: args.userId,
      clerkUserId: args.clerkUserId,
      emoji: args.emoji,
      createdAt: Date.now(),
    });

    return { emoji: args.emoji };
  },
});
