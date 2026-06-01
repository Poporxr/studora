import { NextResponse } from "next/server";
import {
  Prisma,
  ResourceReportReason,
  ResourceReportStatus,
} from "@/app/generated/prisma/client";
import { requireStudentUser } from "@/lib/auth/current-user";
import { rateLimit } from "@/lib/redis";
import prisma from "@/lib/prisma";
import {
  getAccessibleStudentResource,
  getRequestIpAddress,
} from "@/lib/student-resource-access";
import { validatePublicTextPolicy } from "@/lib/student-content-policy";

export const runtime = "nodejs";

const reportReasons = new Set<string>(Object.values(ResourceReportReason));

type ResourceReportPayload = {
  note?: unknown;
  reason?: unknown;
  resourceId?: unknown;
};

function normalizeNote(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function validateReportNote(note: string) {
  if (!note) {
    return null;
  }

  if (note.length < 10) {
    return "Add at least 10 characters, or leave the details blank.";
  }

  if (note.length > 500) {
    return "Report details must be 500 characters or fewer.";
  }

  const policy = validatePublicTextPolicy(note, "Report details");

  return policy.ok ? null : policy.message;
}

export async function POST(request: Request) {
  const user = await requireStudentUser();
  const limit = await rateLimit({
    key: `studora:ratelimit:resource-reports:${user.id}`,
    limit: 10,
    windowSeconds: 60,
  });

  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many reports. Try again shortly." },
      {
        headers: { "Retry-After": String(limit.resetSeconds) },
        status: 429,
      },
    );
  }

  const payload = (await request.json().catch(() => null)) as
    | ResourceReportPayload
    | null;
  const resourceId =
    typeof payload?.resourceId === "string" ? payload.resourceId.trim() : "";
  const reason =
    typeof payload?.reason === "string" ? payload.reason.trim() : "";
  const note = normalizeNote(payload?.note);

  if (!resourceId) {
    return NextResponse.json({ error: "Resource id is required." }, { status: 400 });
  }

  if (!reportReasons.has(reason)) {
    return NextResponse.json(
      { error: "Choose a valid report reason." },
      { status: 400 },
    );
  }

  const noteError = validateReportNote(note);

  if (noteError) {
    return NextResponse.json({ error: noteError }, { status: 400 });
  }

  const resource = await getAccessibleStudentResource(resourceId, user);

  if (!resource) {
    return NextResponse.json({ error: "Resource not found." }, { status: 404 });
  }

  const metadata = {
    ipAddress: getRequestIpAddress(request),
    userAgent: request.headers.get("user-agent"),
  };

  if (!prisma.resourceReport) {
    return NextResponse.json(
      {
        error:
          "Reporting is not ready yet. Restart the dev server after generating Prisma.",
      },
      { status: 503 },
    );
  }

  try {
    const report = await prisma.resourceReport.upsert({
      create: {
        metadata,
        note: note || null,
        reason: reason as ResourceReportReason,
        reporterId: user.id,
        resourceId: resource.id,
      },
      update: {
        metadata,
        note: note || null,
        reason: reason as ResourceReportReason,
        status: ResourceReportStatus.OPEN,
      },
      where: {
        resourceId_reporterId: {
          reporterId: user.id,
          resourceId: resource.id,
        },
      },
    });

    return NextResponse.json({
      ok: true,
      reportId: report.id,
      status: report.status,
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      ["P2021", "P2022"].includes(error.code)
    ) {
      return NextResponse.json(
        {
          error:
            "Reporting is not ready yet. Apply the latest Prisma migration.",
        },
        { status: 503 },
      );
    }

    throw error;
  }
}
