import { v } from "convex/values";
import { mutation, query, type MutationCtx } from "./_generated/server";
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

// ── Communities (internal type "group") ────────────────────────────────────

async function requireMembership(
  ctx: MutationCtx,
  conversationId: Id<"conversations">,
  userId: string,
) {
  const membership = await ctx.db
    .query("conversationMembers")
    .withIndex("by_conversation_user", (q) => q.eq("conversationId", conversationId).eq("userId", userId))
    .first();
  if (!membership || membership.leftAt) throw new Error("Not a member of this community.");
  return membership;
}

function requireRole(membership: Doc<"conversationMembers">, allowed: Array<"owner" | "admin" | "member">) {
  if (!allowed.includes(membership.role)) {
    throw new Error("You don't have permission to do that.");
  }
}

export const createGroup = mutation({
  args: {
    creatorUserId: postgresId,
    clerkUserId: v.optional(v.string()),
    title: v.string(),
    description: v.optional(v.string()),
    memberUserIds: v.array(postgresId),
  },
  handler: async (ctx, args) => {
    const title = args.title.trim();
    if (!title) throw new Error("A community needs a name.");
    if (title.length > 80) throw new Error("Community name is too long.");

    const now = Date.now();
    const conversationId = await ctx.db.insert("conversations", {
      type: "group",
      title,
      description: args.description?.trim() || undefined,
      createdByUserId: args.creatorUserId,
      createdAt: now,
      updatedAt: now,
    });

    await ctx.db.insert("conversationMembers", {
      conversationId,
      userId: args.creatorUserId,
      clerkUserId: args.clerkUserId,
      role: "owner",
      joinedAt: now,
    });

    const uniqueMemberIds = Array.from(new Set(args.memberUserIds)).filter((id) => id !== args.creatorUserId);
    for (const userId of uniqueMemberIds) {
      await ctx.db.insert("conversationMembers", {
        conversationId,
        userId,
        role: "member",
        joinedAt: now,
      });
    }

    return { conversationId };
  },
});

export const addMembers = mutation({
  args: {
    conversationId: v.id("conversations"),
    actorUserId: postgresId,
    memberUserIds: v.array(postgresId),
  },
  handler: async (ctx, args) => {
    const actorMembership = await requireMembership(ctx, args.conversationId, args.actorUserId);
    requireRole(actorMembership, ["owner", "admin"]);

    const now = Date.now();
    let added = 0;
    for (const userId of new Set(args.memberUserIds)) {
      const existing = await ctx.db
        .query("conversationMembers")
        .withIndex("by_conversation_user", (q) => q.eq("conversationId", args.conversationId).eq("userId", userId))
        .first();

      if (existing && !existing.leftAt) continue; // already a member
      if (existing) {
        // Rejoining after having left — revive rather than duplicate.
        await ctx.db.patch(existing._id, { leftAt: undefined, role: "member", joinedAt: now });
      } else {
        await ctx.db.insert("conversationMembers", { conversationId: args.conversationId, userId, role: "member", joinedAt: now });
      }
      added += 1;
    }

    return { added };
  },
});

export const updateMemberRole = mutation({
  args: {
    conversationId: v.id("conversations"),
    actorUserId: postgresId,
    targetUserId: postgresId,
    role: v.union(v.literal("member"), v.literal("admin")),
  },
  handler: async (ctx, args) => {
    const actorMembership = await requireMembership(ctx, args.conversationId, args.actorUserId);
    requireRole(actorMembership, ["owner"]);

    if (args.targetUserId === args.actorUserId) {
      throw new Error("You can't change your own role.");
    }

    const targetMembership = await requireMembership(ctx, args.conversationId, args.targetUserId);
    if (targetMembership.role === "owner") {
      throw new Error("Ownership can't be reassigned this way.");
    }

    await ctx.db.patch(targetMembership._id, { role: args.role });
    return { success: true };
  },
});

export const removeMember = mutation({
  args: {
    conversationId: v.id("conversations"),
    actorUserId: postgresId,
    targetUserId: postgresId,
  },
  handler: async (ctx, args) => {
    const actorMembership = await requireMembership(ctx, args.conversationId, args.actorUserId);
    const isSelf = args.actorUserId === args.targetUserId;

    if (!isSelf) {
      requireRole(actorMembership, ["owner", "admin"]);
    }

    const targetMembership = await requireMembership(ctx, args.conversationId, args.targetUserId);
    if (targetMembership.role === "owner") {
      throw new Error(
        isSelf
          ? "As the owner, delete the community instead of leaving it."
          : "The owner can't be removed."
      );
    }
    // Admins can't remove other admins — only the owner can.
    if (!isSelf && targetMembership.role === "admin" && actorMembership.role !== "owner") {
      throw new Error("Only the owner can remove an admin.");
    }

    await ctx.db.patch(targetMembership._id, { leftAt: Date.now() });
    return { success: true };
  },
});

export const updateGroupInfo = mutation({
  args: {
    conversationId: v.id("conversations"),
    actorUserId: postgresId,
    title: v.optional(v.string()),
    description: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const actorMembership = await requireMembership(ctx, args.conversationId, args.actorUserId);
    requireRole(actorMembership, ["owner", "admin"]);

    const patch: Record<string, unknown> = { updatedAt: Date.now() };
    if (args.title !== undefined) {
      const title = args.title.trim();
      if (!title) throw new Error("A community needs a name.");
      if (title.length > 80) throw new Error("Community name is too long.");
      patch.title = title;
    }
    if (args.description !== undefined) {
      patch.description = args.description.trim() || undefined;
    }

    await ctx.db.patch(args.conversationId, patch);
    return { success: true };
  },
});

/** Owner-only — disbands the community by removing every member rather than deleting rows outright (keeps message history intact for anyone who still has it cached, same as any other "left" conversation). */
export const deleteGroup = mutation({
  args: {
    conversationId: v.id("conversations"),
    actorUserId: postgresId,
  },
  handler: async (ctx, args) => {
    const actorMembership = await requireMembership(ctx, args.conversationId, args.actorUserId);
    requireRole(actorMembership, ["owner"]);

    const members = await ctx.db
      .query("conversationMembers")
      .withIndex("by_conversation", (q) => q.eq("conversationId", args.conversationId))
      .collect();

    const now = Date.now();
    for (const member of members) {
      if (!member.leftAt) await ctx.db.patch(member._id, { leftAt: now });
    }

    return { success: true };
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
