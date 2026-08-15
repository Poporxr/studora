import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

const postgresId = v.string();

const visibilityStatus = v.union(
  v.literal("visible"),
  v.literal("hidden"),
  v.literal("deleted"),
  v.literal("flagged"),
);

const reactionType = v.union(
  v.literal("like"),
  v.literal("love"),
  v.literal("helpful"),
  v.literal("thanks"),
  v.literal("insightful"),
);

const messageStatus = v.union(
  v.literal("sending"),
  v.literal("sent"),
  v.literal("delivered"),
  v.literal("read"),
  v.literal("failed"),
);

export default defineSchema({
  comments: defineTable({
    seedKey: v.optional(v.string()),
    resourceId: postgresId,
    universityId: postgresId,
    authorUserId: postgresId,
    clerkUserId: v.optional(v.string()),
    parentCommentId: v.optional(v.id("comments")),
    body: v.string(),
    status: visibilityStatus,
    editedAt: v.optional(v.number()),
    deletedAt: v.optional(v.number()),
    metadata: v.optional(v.any()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_resource_created", ["resourceId", "createdAt"])
    .index("by_resource_status_created", ["resourceId", "status", "createdAt"])
    .index("by_parent_created", ["parentCommentId", "createdAt"])
    .index("by_author_created", ["authorUserId", "createdAt"])
    .index("by_university_created", ["universityId", "createdAt"])
    .index("by_seed_key", ["seedKey"]),

  commentReactions: defineTable({
    seedKey: v.optional(v.string()),
    commentId: v.id("comments"),
    resourceId: postgresId,
    userId: postgresId,
    clerkUserId: v.optional(v.string()),
    type: reactionType,
    createdAt: v.number(),
  })
    .index("by_comment", ["commentId"])
    .index("by_comment_user", ["commentId", "userId"])
    .index("by_resource_created", ["resourceId", "createdAt"])
    .index("by_user_created", ["userId", "createdAt"])
    .index("by_seed_key", ["seedKey"]),

  commentViews: defineTable({
    commentId: v.id("comments"),
    userId: postgresId,
    createdAt: v.number(),
  })
    .index("by_comment", ["commentId"])
    .index("by_comment_user", ["commentId", "userId"]),

  resourceReactions: defineTable({
    seedKey: v.optional(v.string()),
    resourceId: postgresId,
    universityId: postgresId,
    userId: postgresId,
    clerkUserId: v.optional(v.string()),
    type: reactionType,
    createdAt: v.number(),
  })
    .index("by_resource", ["resourceId"])
    .index("by_resource_user", ["resourceId", "userId"])
    .index("by_user_created", ["userId", "createdAt"])
    .index("by_university_created", ["universityId", "createdAt"])
    .index("by_seed_key", ["seedKey"]),

  resourceReposts: defineTable({
    seedKey: v.optional(v.string()),
    resourceId: postgresId,
    universityId: postgresId,
    userId: postgresId,
    clerkUserId: v.optional(v.string()),
    note: v.optional(v.string()),
    status: visibilityStatus,
    createdAt: v.number(),
    deletedAt: v.optional(v.number()),
  })
    .index("by_resource_created", ["resourceId", "createdAt"])
    .index("by_user_created", ["userId", "createdAt"])
    .index("by_university_created", ["universityId", "createdAt"])
    .index("by_seed_key", ["seedKey"]),

  conversations: defineTable({
    // "group" is the internal type value (unchanged to avoid a data
    // migration) — every user-facing surface calls it "Community".
    type: v.union(v.literal("direct"), v.literal("group"), v.literal("support")),
    title: v.optional(v.string()),
    description: v.optional(v.string()),
    createdByUserId: postgresId,
    universityId: v.optional(postgresId),
    lastMessageAt: v.optional(v.number()),
    metadata: v.optional(v.any()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_created_by", ["createdByUserId", "createdAt"])
    .index("by_university_updated", ["universityId", "updatedAt"]),

  conversationMembers: defineTable({
    conversationId: v.id("conversations"),
    userId: postgresId,
    clerkUserId: v.optional(v.string()),
    role: v.union(v.literal("member"), v.literal("admin"), v.literal("owner")),
    mutedUntil: v.optional(v.number()),
    lastReadAt: v.optional(v.number()),
    joinedAt: v.number(),
    leftAt: v.optional(v.number()),
  })
    .index("by_conversation", ["conversationId"])
    .index("by_user", ["userId"])
    .index("by_conversation_user", ["conversationId", "userId"]),

  chatMessages: defineTable({
    conversationId: v.id("conversations"),
    senderUserId: postgresId,
    clerkUserId: v.optional(v.string()),
    clientMessageId: v.optional(v.string()),
    body: v.string(),
    attachmentIds: v.optional(v.array(v.string())),
    status: messageStatus,
    replyToMessageId: v.optional(v.id("chatMessages")),
    editedAt: v.optional(v.number()),
    deletedAt: v.optional(v.number()),
    metadata: v.optional(v.any()),
    createdAt: v.number(),
  })
    .index("by_conversation_created", ["conversationId", "createdAt"])
    .index("by_conversation_client", ["conversationId", "clientMessageId"])
    .index("by_sender_created", ["senderUserId", "createdAt"]),

  chatMessageReactions: defineTable({
    messageId: v.id("chatMessages"),
    conversationId: v.id("conversations"),
    userId: postgresId,
    clerkUserId: v.optional(v.string()),
    emoji: v.string(),
    createdAt: v.number(),
  })
    .index("by_message", ["messageId"])
    .index("by_message_user", ["messageId", "userId"])
    .index("by_conversation_created", ["conversationId", "createdAt"]),

  aiChatSessions: defineTable({
    seedKey: v.optional(v.string()),
    postgresToolSessionId: v.optional(postgresId),
    userId: postgresId,
    clerkUserId: v.optional(v.string()),
    toolKey: v.string(),
    title: v.optional(v.string()),
    status: v.union(v.literal("running"), v.literal("completed"), v.literal("failed"), v.literal("canceled")),
    metadata: v.optional(v.any()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_user_updated", ["userId", "updatedAt"])
    .index("by_tool_user", ["toolKey", "userId"])
    .index("by_seed_key", ["seedKey"]),

  aiChatMessages: defineTable({
    seedKey: v.optional(v.string()),
    sessionId: v.id("aiChatSessions"),
    role: v.union(v.literal("user"), v.literal("assistant"), v.literal("system")),
    content: v.string(),
    citations: v.optional(v.any()),
    tokenCount: v.optional(v.number()),
    createdAt: v.number(),
  })
    .index("by_session_created", ["sessionId", "createdAt"])
    .index("by_seed_key", ["seedKey"]),

  toolProgress: defineTable({
    seedKey: v.optional(v.string()),
    postgresToolSessionId: v.optional(postgresId),
    userId: postgresId,
    clerkUserId: v.optional(v.string()),
    toolKey: v.string(),
    step: v.string(),
    percent: v.number(),
    status: v.union(v.literal("queued"), v.literal("running"), v.literal("completed"), v.literal("failed")),
    message: v.optional(v.string()),
    error: v.optional(v.string()),
    payload: v.optional(v.any()),
    createdAt: v.number(),
    updatedAt: v.number(),
    expiresAt: v.optional(v.number()),
  })
    .index("by_user_updated", ["userId", "updatedAt"])
    .index("by_tool_session", ["postgresToolSessionId"])
    .index("by_expires", ["expiresAt"])
    .index("by_seed_key", ["seedKey"]),

  liveNotifications: defineTable({
    seedKey: v.optional(v.string()),
    postgresNotificationId: v.optional(postgresId),
    userId: postgresId,
    clerkUserId: v.optional(v.string()),
    title: v.string(),
    body: v.optional(v.string()),
    type: v.string(),
    actionUrl: v.optional(v.string()),
    readAt: v.optional(v.number()),
    metadata: v.optional(v.any()),
    createdAt: v.number(),
  })
    .index("by_user_created", ["userId", "createdAt"])
    .index("by_user_read_created", ["userId", "readAt", "createdAt"])
    .index("by_seed_key", ["seedKey"]),

  unreadCounts: defineTable({
    seedKey: v.optional(v.string()),
    userId: postgresId,
    clerkUserId: v.optional(v.string()),
    scope: v.union(v.literal("notifications"), v.literal("chat"), v.literal("comments")),
    scopeId: v.optional(v.string()),
    count: v.number(),
    updatedAt: v.number(),
  })
    .index("by_user_scope", ["userId", "scope"])
    .index("by_user_scope_id", ["userId", "scope", "scopeId"])
    .index("by_seed_key", ["seedKey"]),

  presence: defineTable({
    userId: postgresId,
    clerkUserId: v.optional(v.string()),
    scope: v.union(v.literal("resource"), v.literal("conversation"), v.literal("tool"), v.literal("global")),
    scopeId: v.optional(v.string()),
    state: v.union(v.literal("online"), v.literal("away"), v.literal("typing"), v.literal("offline")),
    lastSeenAt: v.number(),
    metadata: v.optional(v.any()),
  })
    .index("by_scope_seen", ["scope", "scopeId", "lastSeenAt"])
    .index("by_user_scope", ["userId", "scope", "scopeId"]),

  activityEvents: defineTable({
    seedKey: v.optional(v.string()),
    userId: postgresId,
    clerkUserId: v.optional(v.string()),
    universityId: v.optional(postgresId),
    resourceId: v.optional(postgresId),
    type: v.string(),
    message: v.optional(v.string()),
    metadata: v.optional(v.any()),
    createdAt: v.number(),
  })
    .index("by_user_created", ["userId", "createdAt"])
    .index("by_resource_created", ["resourceId", "createdAt"])
    .index("by_university_created", ["universityId", "createdAt"])
    .index("by_seed_key", ["seedKey"]),
});
