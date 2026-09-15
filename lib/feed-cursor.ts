import type { Prisma } from "@/app/generated/prisma/client";
import prisma from "@/lib/prisma";

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isFeedCursor(cursor: string) {
  if (uuid.test(cursor)) return true; // Cached cursors from older clients.
  const [version, time, id, extra] = cursor.split(".");
  return version === "v1" && /^\d{1,15}$/.test(time ?? "") && Number.isFinite(new Date(Number(time)).getTime()) && uuid.test(id ?? "") && extra === undefined;
}

export function encodeFeedCursor(resource: { id: string; createdAt: Date }) {
  return `v1.${resource.createdAt.getTime()}.${resource.id}`;
}

export async function feedCursorWhere(cursor?: string | null): Promise<Prisma.ResourceWhereInput> {
  if (!cursor) return {};
  if (!isFeedCursor(cursor)) throw new Error("Invalid feed cursor.");
  const boundary = uuid.test(cursor)
    ? await prisma.resource.findUnique({ where: { id: cursor }, select: { id: true, createdAt: true } })
    : { id: cursor.split(".")[2], createdAt: new Date(Number(cursor.split(".")[1])) };
  if (!boundary) return { id: { in: [] } };
  return { OR: [
    { createdAt: { lt: boundary.createdAt } },
    { createdAt: boundary.createdAt, id: { lt: boundary.id } },
  ] };
}
