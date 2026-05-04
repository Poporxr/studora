import { verifyWebhook } from "@clerk/nextjs/webhooks";
import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import {
  syncClerkWebhookUser,
  toInputJson,
} from "@/lib/auth/sync-clerk-user";

export const runtime = "nodejs";

function webhookEventId(request: NextRequest) {
  return request.headers.get("svix-id");
}

export async function POST(request: NextRequest) {
  const externalId = webhookEventId(request);

  try {
    const event = await verifyWebhook(request);

    if (externalId) {
      const existingEvent = await prisma.webhookEvent.findUnique({
        where: {
          provider_externalId: {
            provider: "clerk",
            externalId,
          },
        },
        select: { processedAt: true },
      });

      if (existingEvent?.processedAt) {
        return NextResponse.json({ success: true, duplicate: true });
      }
    }

    if (event.type === "user.created" || event.type === "user.updated") {
      await syncClerkWebhookUser(event.data);
    }

    if (event.type === "user.deleted" && event.data.id) {
      await prisma.user.updateMany({
        where: { clerkId: event.data.id },
        data: { deletedAt: new Date() },
      });
    }

    if (externalId) {
      await prisma.webhookEvent.upsert({
        where: {
          provider_externalId: {
            provider: "clerk",
            externalId,
          },
        },
        create: {
          provider: "clerk",
          externalId,
          eventType: event.type,
          payload: toInputJson(event),
          processedAt: new Date(),
        },
        update: {
          eventType: event.type,
          payload: toInputJson(event),
          processedAt: new Date(),
          error: null,
        },
      });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    if (externalId) {
      await prisma.webhookEvent.upsert({
        where: {
          provider_externalId: {
            provider: "clerk",
            externalId,
          },
        },
        create: {
          provider: "clerk",
          externalId,
          eventType: "verification_or_processing_failed",
          payload: toInputJson({ externalId }),
          error: error instanceof Error ? error.message : "Unknown webhook error.",
        },
        update: {
          error: error instanceof Error ? error.message : "Unknown webhook error.",
        },
      });
    }

    return NextResponse.json(
      { error: "Webhook verification or processing failed." },
      { status: 400 },
    );
  }
}
