import { internal } from "./_generated/api";
import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { paginationOptsValidator } from "convex/server";

const postgresId = v.string();

export const send = mutation({
  args: {
    conversationId: v.id("conversations"),
    senderUserId: postgresId,
    clerkUserId: v.optional(v.string()),
    clientMessageId: v.optional(v.string()),
    body: v.string(),
    isMath: v.optional(v.boolean()),
    replyToMessageId: v.optional(v.id("chatMessages")),
  },
  handler: async (ctx, args) => {
    const membership = await ctx.db
      .query("conversationMembers")
      .withIndex("by_conversation_user", (q) => q.eq("conversationId", args.conversationId).eq("userId", args.senderUserId))
      .first();

    if (!membership || membership.leftAt) {
      throw new Error("You're not a member of this conversation.");
    }

    if (args.clientMessageId) {
      const existing = await ctx.db
        .query("chatMessages")
        .withIndex("by_conversation_client", (q) =>
          q.eq("conversationId", args.conversationId).eq("clientMessageId", args.clientMessageId)
        )
        .first();

      if (existing) {
        return { messageId: existing._id, createdAt: existing.createdAt };
      }
    }

    // The replied-to message has to actually exist in this same
    // conversation — otherwise silently drop the reference rather than
    // trusting an arbitrary client-supplied id.
    let replyToMessageId: typeof args.replyToMessageId;
    if (args.replyToMessageId) {
      const target = await ctx.db.get(args.replyToMessageId);
      if (target && target.conversationId === args.conversationId && !target.deletedAt) {
        replyToMessageId = args.replyToMessageId;
      }
    }

    const now = Date.now();
    const messageId = await ctx.db.insert("chatMessages", {
      conversationId: args.conversationId,
      senderUserId: args.senderUserId,
      clerkUserId: args.clerkUserId,
      clientMessageId: args.clientMessageId,
      body: args.body,
      status: "sent",
      replyToMessageId,
      metadata: args.isMath ? { isMath: true } : undefined,
      createdAt: now,
    });

    await ctx.db.patch(args.conversationId, { lastMessageAt: now, updatedAt: now });
    // Sending a message counts as having read up to this point yourself.
    await ctx.db.patch(membership._id, { lastReadAt: now });

    await ctx.scheduler.runAfter(0, internal.notifications.deliverChat, { messageId });
    return { messageId, createdAt: now };
  },
});

export const listByConversationPaginated = query({
  args: {
    conversationId: v.id("conversations"),
    paginationOpts: paginationOptsValidator,
  },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("chatMessages")
      .withIndex("by_conversation_created", (q) => q.eq("conversationId", args.conversationId))
      .order("desc")
      .paginate(args.paginationOpts);
  },
});

/** Batch lookup for building reply-preview snippets — skips anything missing/deleted rather than erroring, since the original may have since been removed. */
export const getManyByIds = query({
  args: {
    messageIds: v.array(v.id("chatMessages")),
  },
  handler: async (ctx, args) => {
    const uniqueIds = Array.from(new Set(args.messageIds));
    const results: Record<string, { body: string; senderUserId: string } | null> = {};

    for (const id of uniqueIds) {
      const message = await ctx.db.get(id);
      results[id] = message && !message.deletedAt ? { body: message.body, senderUserId: message.senderUserId } : null;
    }

    return results;
  },
});
