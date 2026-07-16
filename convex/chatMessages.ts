import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { paginationOptsValidator } from "convex/server";

const postgresId = v.string();

export const send = mutation({
  args: {
    conversationId: v.id("conversations"),
    senderUserId: postgresId,
    clerkUserId: v.optional(v.string()),
    body: v.string(),
    isMath: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const membership = await ctx.db
      .query("conversationMembers")
      .withIndex("by_conversation_user", (q) => q.eq("conversationId", args.conversationId).eq("userId", args.senderUserId))
      .first();

    if (!membership || membership.leftAt) {
      throw new Error("You're not a member of this conversation.");
    }

    const now = Date.now();
    const messageId = await ctx.db.insert("chatMessages", {
      conversationId: args.conversationId,
      senderUserId: args.senderUserId,
      clerkUserId: args.clerkUserId,
      body: args.body,
      status: "sent",
      metadata: args.isMath ? { isMath: true } : undefined,
      createdAt: now,
    });

    await ctx.db.patch(args.conversationId, { lastMessageAt: now, updatedAt: now });
    // Sending a message counts as having read up to this point yourself.
    await ctx.db.patch(membership._id, { lastReadAt: now });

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
