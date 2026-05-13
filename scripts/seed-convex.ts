import "dotenv/config";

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
  "This helped me find the right revision angle before class.",
  "The course code and semester match what we used in my department.",
  "Useful material. I would pair this with the lecturer's examples.",
  "The file is readable and the topics line up with the outline.",
  "Good resource for quick exam prep.",
  "I used this to compare past question patterns.",
  "This should help anyone catching up before tests.",
  "The notes are clearer than the copy circulating in my class group.",
] as const;

const reactionTypes = ["like", "helpful", "thanks", "insightful", "love"] as const;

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

async function main() {
  const [resources, users, notifications, toolSessions] = await Promise.all([
    prisma.resource.findMany({
      where: {
        deletedAt: null,
        status: ResourceStatus.APPROVED,
      },
      orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
      take: 40,
      select: {
        id: true,
        title: true,
        universityId: true,
        authorId: true,
        publishedAt: true,
        createdAt: true,
        bookmarkCount: true,
        downloadCount: true,
      },
    }),
    prisma.user.findMany({
      where: {
        deletedAt: null,
        status: "ACTIVE",
      },
      orderBy: { createdAt: "asc" },
      take: 80,
      select: {
        id: true,
        clerkId: true,
        firstName: true,
        lastName: true,
        username: true,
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

  if (resources.length === 0 || users.length === 0) {
    throw new Error("Seed Postgres first. Convex seed needs at least one approved resource and one user.");
  }

  const commentInputs = resources.flatMap((resource, resourceIndex) => {
    const count = 2 + (resourceIndex % 3);
    return Array.from({ length: count }, (_, commentIndex) => {
      const user = compactUser(pick(users, resourceIndex + commentIndex + 1));
      const createdAt = timestamp(resource.publishedAt ?? resource.createdAt, (commentIndex + 1) * 45 * 60 * 1000);

      return {
        seedKey: `postgres:comment:${resource.id}:${commentIndex + 1}`,
        resourceId: resource.id,
        universityId: resource.universityId,
        authorUserId: user.id,
        clerkUserId: user.clerkUserId,
        body: `${pick(commentBodies, resourceIndex + commentIndex)} (${resource.title})`,
        createdAt,
      };
    });
  });

  const resourceReactions = resources.flatMap((resource, resourceIndex) => {
    const count = Math.min(5 + (resource.bookmarkCount % 5), users.length);
    return Array.from({ length: count }, (_, reactionIndex) => {
      const user = compactUser(pick(users, resourceIndex + reactionIndex + 2));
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
      const user = compactUser(pick(users, index + 5));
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

  const activityEvents = resources.slice(0, 80).flatMap((resource, index) => {
    const viewer = compactUser(pick(users, index + 8));
    const uploader = resource.authorId
      ? users.find((user) => user.id === resource.authorId)
      : null;
    const actor = compactUser(uploader ?? pick(users, index));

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

  const clearResult = await convex.mutation((api as any).seed.clearPostgresSeed, {});
  const seedResult = await convex.mutation((api as any).seed.seedFromPostgres, {
    comments: commentInputs,
    resourceReactions,
    resourceReposts,
    activityEvents,
    liveNotifications,
    toolProgress,
    unreadCounts,
  });

  console.log("Cleared previous Convex Postgres seed:", clearResult);
  console.log("Seeded Convex from Postgres:", seedResult);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
