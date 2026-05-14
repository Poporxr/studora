import { config } from "dotenv";

const seedEnvFile = process.env.SEED_ENV_FILE;

config({ path: ".env" });

if (seedEnvFile && seedEnvFile !== ".env") {
  config({ path: seedEnvFile, override: true });
}

import { ConvexHttpClient } from "convex/browser";
import { PrismaPg } from "@prisma/adapter-pg";
import {
  NotificationStatus,
  PrismaClient,
  ResourceStatus,
  ToolSessionStatus,
} from "../app/generated/prisma/client";
import { api } from "../convex/_generated/api";

const connectionString = process.env.DATABASE_URL;
const convexUrl = process.env.NEXT_PUBLIC_CONVEX_URL ?? process.env.CONVEX_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL is required to seed Convex from Postgres.");
}

if (!convexUrl) {
  throw new Error("NEXT_PUBLIC_CONVEX_URL or CONVEX_URL is required to seed Convex.");
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString }),
});

const convex = new ConvexHttpClient(convexUrl);

const commentBodies = [
  "This matches the outline our lecturer gave us, especially the order of the topics.",
  "The worked examples make the concept easier to revise before class.",
  "I like that the definitions are short enough to scan before a test.",
  "This should be useful when comparing past question patterns across sessions.",
  "The diagrams and steps are clear enough for a quick group-study review.",
  "I would still pair this with lecture slides, but it covers the main exam areas.",
  "The section arrangement makes it easier to know what to read first.",
  "This is helpful for checking the parts I missed during the last lecture.",
  "The examples here are close to the kind of questions we usually get.",
  "This gives enough context to revise without opening too many extra files.",
  "I used this to confirm the difference between the similar terms in the topic.",
  "The file is readable on mobile, which helps when revising between classes.",
] as const;

const reactionTypes = ["like", "helpful", "thanks", "insightful", "love"] as const;

async function clearPostgresSeedRows() {
  let totalDeleted = 0;

  while (true) {
    const result = await convex.mutation(api.seed.clearPostgresSeed, {
      limitPerTable: 250,
    });

    totalDeleted += result.deleted;

    if (result.deleted === 0) {
      return { deleted: totalDeleted };
    }
  }
}

function timestamp(value: Date | null | undefined, fallbackOffset = 0) {
  return (value?.getTime() ?? Date.now()) + fallbackOffset;
}

function pick<T>(items: readonly T[], index: number) {
  return items[index % items.length];
}

function compactUser(user: {
  id: string;
  clerkId: string;
  firstName: string | null;
  lastName: string | null;
  username: string | null;
}) {
  return {
    id: user.id,
    clerkUserId: user.clerkId,
    name:
      [user.firstName, user.lastName].filter(Boolean).join(" ") ||
      user.username ||
      "Studora user",
  };
}

function incrementCount(map: Map<string, number>, resourceId: string) {
  map.set(resourceId, (map.get(resourceId) ?? 0) + 1);
}

function countByResource(items: { resourceId: string }[]) {
  const counts = new Map<string, number>();

  for (const item of items) {
    incrementCount(counts, item.resourceId);
  }

  return counts;
}

function groupResourcesBySocialCounts(
  resources: { id: string }[],
  counts: {
    comments: Map<string, number>;
    reactions: Map<string, number>;
    reposts: Map<string, number>;
  },
) {
  const groups = new Map<
    string,
    {
      commentCount: number;
      reactionCount: number;
      repostCount: number;
      resourceIds: string[];
    }
  >();

  for (const resource of resources) {
    const commentCount = counts.comments.get(resource.id) ?? 0;
    const reactionCount = counts.reactions.get(resource.id) ?? 0;
    const repostCount = counts.reposts.get(resource.id) ?? 0;
    const key = `${commentCount}:${reactionCount}:${repostCount}`;
    const group =
      groups.get(key) ??
      {
        commentCount,
        reactionCount,
        repostCount,
        resourceIds: [],
      };

    group.resourceIds.push(resource.id);
    groups.set(key, group);
  }

  return [...groups.values()];
}

function getResourceContext(resource: {
  title: string;
  course: {
    code: string;
    title: string;
    level: { code: string; name: string } | null;
  } | null;
  pastQuestion: { department: string | null; level: string | null } | null;
}) {
  const courseLabel = resource.course
    ? `${resource.course.code} ${resource.course.title}`
    : resource.title;
  const levelLabel =
    resource.course?.level?.code ??
    resource.course?.level?.name ??
    resource.pastQuestion?.level ??
    "general level";

  return { courseLabel, levelLabel };
}

function makeCommentBody(
  resource: {
    title: string;
    course: {
      code: string;
      title: string;
      level: { code: string; name: string } | null;
    } | null;
    pastQuestion: { department: string | null; level: string | null } | null;
  },
  resourceIndex: number,
  commentIndex: number,
) {
  const { courseLabel, levelLabel } = getResourceContext(resource);
  const base = pick(commentBodies, resourceIndex * 5 + commentIndex);

  if (commentIndex % 3 === 0) {
    return `${base} For ${courseLabel}, this feels right for ${levelLabel} revision.`;
  }

  if (commentIndex % 3 === 1) {
    return `${base} Has anyone compared this with the latest ${courseLabel} class note?`;
  }

  return `${base} I am saving this for ${levelLabel} exam prep.`;
}

async function main() {
  const [resources, studentUsers, notifications, toolSessions] = await Promise.all([
    prisma.resource.findMany({
      where: {
        deletedAt: null,
        status: ResourceStatus.APPROVED,
        OR: [
          {
            course: {
              department: {
                OR: [
                  { code: { equals: "CSC", mode: "insensitive" } },
                  { name: { contains: "Computer Science", mode: "insensitive" } },
                ],
              },
            },
          },
          {
            pastQuestion: {
              is: {
                department: { contains: "Computer Science", mode: "insensitive" },
              },
            },
          },
          {
            pastQuestion: {
              is: {
                department: { contains: "CSC", mode: "insensitive" },
              },
            },
          },
        ],
      },
      orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
      select: {
        id: true,
        title: true,
        universityId: true,
        authorId: true,
        publishedAt: true,
        createdAt: true,
        bookmarkCount: true,
        downloadCount: true,
        course: {
          select: {
            code: true,
            title: true,
            level: {
              select: {
                code: true,
                name: true,
              },
            },
          },
        },
        pastQuestion: {
          select: {
            department: true,
            level: true,
          },
        },
      },
    }),
    prisma.user.findMany({
      where: {
        deletedAt: null,
        status: "ACTIVE",
        studentProfile: {
          isNot: null,
        },
      },
      orderBy: [
        {
          studentProfile: {
            departmentId: {
              sort: "asc",
              nulls: "last",
            },
          },
        },
        { createdAt: "asc" },
      ],
      select: {
        id: true,
        clerkId: true,
        firstName: true,
        lastName: true,
        username: true,
        studentProfile: {
          select: {
            department: {
              select: {
                code: true,
                name: true,
              },
            },
            level: {
              select: {
                code: true,
                name: true,
              },
            },
          },
        },
      },
    }),
    prisma.notification.findMany({
      orderBy: { createdAt: "desc" },
      take: 60,
      select: {
        id: true,
        userId: true,
        title: true,
        body: true,
        type: true,
        status: true,
        actionUrl: true,
        readAt: true,
        createdAt: true,
        user: {
          select: {
            clerkId: true,
          },
        },
      },
    }),
    prisma.toolSession.findMany({
      where: {
        deletedAt: null,
        status: {
          in: [
            ToolSessionStatus.RUNNING,
            ToolSessionStatus.COMPLETED,
            ToolSessionStatus.FAILED,
            ToolSessionStatus.SAVED,
          ],
        },
      },
      orderBy: { createdAt: "desc" },
      take: 50,
      select: {
        id: true,
        userId: true,
        title: true,
        status: true,
        createdAt: true,
        completedAt: true,
        errorMessage: true,
        user: {
          select: {
            clerkId: true,
          },
        },
        tool: {
          select: {
            key: true,
            name: true,
          },
        },
      },
    }),
  ]);

  if (resources.length === 0 || studentUsers.length === 0) {
    throw new Error(
      "Seed Postgres first. Convex seed needs Computer Science resources and student profiles.",
    );
  }

  const computerScienceUsers = studentUsers.filter((user) => {
    const department = user.studentProfile?.department;

    return (
      department?.code?.toLowerCase() === "csc" ||
      department?.name?.toLowerCase().includes("computer science")
    );
  });
  const commentAuthors =
    computerScienceUsers.length >= 5 ? computerScienceUsers : studentUsers;
  const minimumCommentsPerResource = 5;

  const commentInputs = resources.flatMap((resource, resourceIndex) => {
    const count = Math.max(
      minimumCommentsPerResource,
      Math.min(commentAuthors.length, minimumCommentsPerResource + (resourceIndex % 3)),
    );
    return Array.from({ length: count }, (_, commentIndex) => {
      const user = compactUser(
        pick(commentAuthors, resourceIndex * minimumCommentsPerResource + commentIndex),
      );
      const createdAt = timestamp(resource.publishedAt ?? resource.createdAt, (commentIndex + 1) * 45 * 60 * 1000);

      return {
        seedKey: `postgres:comment:${resource.id}:${commentIndex + 1}`,
        resourceId: resource.id,
        universityId: resource.universityId,
        authorUserId: user.id,
        clerkUserId: user.clerkUserId,
        body: makeCommentBody(resource, resourceIndex, commentIndex),
        createdAt,
      };
    });
  });

  const resourceReactions = resources.flatMap((resource, resourceIndex) => {
    const count = Math.min(5 + (resource.bookmarkCount % 5), studentUsers.length);
    return Array.from({ length: count }, (_, reactionIndex) => {
      const user = compactUser(pick(studentUsers, resourceIndex + reactionIndex + 2));
      return {
        seedKey: `postgres:resourceReaction:${resource.id}:${user.id}`,
        resourceId: resource.id,
        universityId: resource.universityId,
        userId: user.id,
        clerkUserId: user.clerkUserId,
        type: pick(reactionTypes, resourceIndex + reactionIndex),
        createdAt: timestamp(resource.publishedAt ?? resource.createdAt, (reactionIndex + 1) * 12 * 60 * 1000),
      };
    });
  });

  const resourceReposts = resources
    .filter((resource, index) => index % 3 === 0 || resource.downloadCount > 30)
    .map((resource, index) => {
      const user = compactUser(pick(studentUsers, index + 5));
      return {
        seedKey: `postgres:resourceRepost:${resource.id}:${user.id}`,
        resourceId: resource.id,
        universityId: resource.universityId,
        userId: user.id,
        clerkUserId: user.clerkUserId,
        note: `Sharing this ${resource.title} with my study group.`,
        createdAt: timestamp(resource.publishedAt ?? resource.createdAt, (index + 1) * 90 * 60 * 1000),
      };
    });

  const resourceIds = new Set(resources.map((resource) => resource.id));
  const orphanedSeedRows = [
    ...commentInputs.map((comment) => ({
      table: "comments",
      seedKey: comment.seedKey,
      resourceId: comment.resourceId,
    })),
    ...resourceReactions.map((reaction) => ({
      table: "resourceReactions",
      seedKey: reaction.seedKey,
      resourceId: reaction.resourceId,
    })),
    ...resourceReposts.map((repost) => ({
      table: "resourceReposts",
      seedKey: repost.seedKey,
      resourceId: repost.resourceId,
    })),
  ].filter((row) => !resourceIds.has(row.resourceId));

  if (orphanedSeedRows.length > 0) {
    throw new Error(
      `Convex seed generated ${orphanedSeedRows.length} rows for missing resources: ${orphanedSeedRows
        .slice(0, 5)
        .map((row) => `${row.table}:${row.seedKey}`)
        .join(", ")}`,
    );
  }

  const activityEvents = resources.slice(0, 80).flatMap((resource, index) => {
    const viewer = compactUser(pick(studentUsers, index + 8));
    const uploader = resource.authorId
      ? studentUsers.find((user) => user.id === resource.authorId)
      : null;
    const actor = compactUser(uploader ?? pick(studentUsers, index));

    return [
      {
        seedKey: `postgres:activity:resource-published:${resource.id}`,
        userId: actor.id,
        clerkUserId: actor.clerkUserId,
        universityId: resource.universityId,
        resourceId: resource.id,
        type: "resource.published",
        message: `${actor.name} published ${resource.title}.`,
        createdAt: timestamp(resource.publishedAt ?? resource.createdAt),
      },
      {
        seedKey: `postgres:activity:resource-viewed:${resource.id}:${viewer.id}`,
        userId: viewer.id,
        clerkUserId: viewer.clerkUserId,
        universityId: resource.universityId,
        resourceId: resource.id,
        type: "resource.viewed",
        message: `${viewer.name} viewed ${resource.title}.`,
        createdAt: timestamp(resource.publishedAt ?? resource.createdAt, 2 * 60 * 60 * 1000),
      },
    ];
  });

  const liveNotifications = notifications.map((notification) => ({
    seedKey: `postgres:notification:${notification.id}`,
    postgresNotificationId: notification.id,
    userId: notification.userId,
    clerkUserId: notification.user.clerkId,
    title: notification.title,
    body: notification.body ?? undefined,
    type: notification.type.toLowerCase(),
    actionUrl: notification.actionUrl ?? undefined,
    readAt: notification.readAt?.getTime(),
    createdAt: notification.createdAt.getTime(),
  }));

  const toolProgress = toolSessions.map((session) => {
    const completed =
      session.status === ToolSessionStatus.COMPLETED ||
      session.status === ToolSessionStatus.SAVED;
    const failed = session.status === ToolSessionStatus.FAILED;

    return {
      seedKey: `postgres:toolProgress:${session.id}`,
      postgresToolSessionId: session.id,
      userId: session.userId,
      clerkUserId: session.user.clerkId,
      toolKey: session.tool.key,
      step: completed ? "saved-result" : failed ? "failed" : "processing",
      percent: completed ? 100 : failed ? 100 : 60,
      status: completed ? "completed" as const : failed ? "failed" as const : "running" as const,
      message: failed
        ? session.errorMessage ?? `${session.tool.name} failed.`
        : completed
          ? `${session.tool.name} result is ready.`
          : `${session.tool.name} is still processing.`,
      createdAt: timestamp(session.completedAt ?? session.createdAt),
    };
  });

  const unreadByUser = new Map<string, { clerkUserId: string; count: number }>();
  for (const notification of notifications) {
    if (notification.status === NotificationStatus.UNREAD) {
      const current = unreadByUser.get(notification.userId);
      unreadByUser.set(notification.userId, {
        clerkUserId: notification.user.clerkId,
        count: (current?.count ?? 0) + 1,
      });
    }
  }

  const unreadCounts = Array.from(unreadByUser.entries()).map(([userId, value]) => ({
    seedKey: `postgres:unread:notifications:${userId}`,
    userId,
    clerkUserId: value.clerkUserId,
    scope: "notifications" as const,
    count: value.count,
    updatedAt: Date.now(),
  }));

  const clearResult = await clearPostgresSeedRows();
  const seedResult = await convex.mutation(api.seed.seedFromPostgres, {
    comments: commentInputs,
    resourceReactions,
    resourceReposts,
    activityEvents,
    liveNotifications,
    toolProgress,
    unreadCounts,
  });

  const commentCounts = countByResource(commentInputs);
  const reactionCounts = countByResource(resourceReactions);
  const repostCounts = countByResource(resourceReposts);
  const socialCounterGroups = groupResourcesBySocialCounts(resources, {
    comments: commentCounts,
    reactions: reactionCounts,
    reposts: repostCounts,
  });

  await prisma.resource.updateMany({
    where: {
      OR: [
        { commentCount: { not: 0 } },
        { reactionCount: { not: 0 } },
        { repostCount: { not: 0 } },
      ],
    },
    data: {
      commentCount: 0,
      reactionCount: 0,
      repostCount: 0,
    },
  });

  for (const group of socialCounterGroups) {
    await prisma.resource.updateMany({
      where: {
        id: { in: group.resourceIds },
      },
      data: {
        commentCount: group.commentCount,
        reactionCount: group.reactionCount,
        repostCount: group.repostCount,
      },
    });
  }

  console.log("Cleared previous Convex Postgres seed:", clearResult);
  console.log("Seeded Convex from Postgres:", seedResult);
  console.log("Synced Postgres resource counters from Convex seed:", {
    resources: resources.length,
    uniqueCommentAuthors: new Set(commentInputs.map((comment) => comment.authorUserId))
      .size,
    comments: commentInputs.length,
    resourceReactions: resourceReactions.length,
    resourceReposts: resourceReposts.length,
  });
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
