import { NextResponse } from "next/server";

import {
  sendWaitlistAdminNotificationEmail,
  sendWaitlistConfirmationEmail,
} from "@/lib/email/send-waitlist-confirmation";
import { rateLimit } from "@/lib/redis";
import { Prisma } from "@/app/generated/prisma/client";
import prisma from "@/lib/prisma";
import { waitlistSchema, type WaitlistInput } from "@/lib/waitlist-schema";

export const dynamic = "force-dynamic";

type RejectedEmailResult = PromiseRejectedResult & {
  reason?: Error | string;
};

function getClientIp(request: Request) {
  const forwardedFor = request.headers.get("x-forwarded-for");
  const realIp = request.headers.get("x-real-ip");

  return forwardedFor?.split(",")[0]?.trim() || realIp || "unknown";
}

export async function POST(request: Request) {
  let payload: WaitlistInput;

  try {
    payload = (await request.json()) as WaitlistInput;
  } catch {
    return NextResponse.json(
      { error: "Invalid request body." },
      { status: 400 },
    );
  }

  const parsed = waitlistSchema.safeParse(payload);

  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Check your details and try again." },
      { status: 400 },
    );
  }

  const { department, email, universityName } = parsed.data;
  const ipKey = getClientIp(request).replaceAll(/[^a-zA-Z0-9:._-]/g, "_");
  const ipLimit = await rateLimit({
    key: `studora:ratelimit:waitlist:ip:${ipKey}`,
    limit: 5,
    windowSeconds: 60 * 60,
  });

  if (!ipLimit.allowed) {
    return NextResponse.json(
      { error: "Too many waitlist attempts. Try again later." },
      {
        status: 429,
        headers: { "Retry-After": String(ipLimit.resetSeconds) },
      },
    );
  }

  const emailLimit = await rateLimit({
    key: `studora:ratelimit:waitlist:email:${email}`,
    limit: 3,
    windowSeconds: 60 * 60 * 24,
  });

  if (!emailLimit.allowed) {
    return NextResponse.json(
      { error: "Too many waitlist attempts for this email. Try again later." },
      {
        status: 429,
        headers: { "Retry-After": String(emailLimit.resetSeconds) },
      },
    );
  }

  try {
    const emailExists = await prisma.waitlistSignup.findUnique({
      where: { email },
      select: { id: true },
    });

    if (emailExists) {
      return NextResponse.json({ error: "Email already used." }, { status: 409 });
    }

    await prisma.waitlistSignup.create({
      data: {
        email,
        universityName,
        department,
        source: "waitlist_page",
        newsletterOptIn: true,
      },
    });

    const emailResults = await Promise.allSettled([
      sendWaitlistConfirmationEmail({
        email,
        universityName,
        department,
      }),
      sendWaitlistAdminNotificationEmail({
        email,
        universityName,
        department,
      }),
    ]);

    const failedEmails = emailResults
      .map((result, index) => ({ result, type: index === 0 ? "confirmation" : "admin" }))
      .filter(
        (entry) => entry.result.status === "rejected",
      ) as Array<{
      result: RejectedEmailResult;
      type: "confirmation" | "admin";
    }>;

    if (failedEmails.length > 0) {
      const failureMessages = failedEmails.map(({ result, type }) => {
        const reason =
          result.reason instanceof Error
            ? result.reason.message
            : String(result.reason);

        return `${type} email: ${reason}`;
      });

      console.error(
        "Failed to send waitlist emails:",
        failureMessages,
      );

      return NextResponse.json({
        success: true,
        emailSent: false,
        warning:
          failedEmails.some(({ type }) => type === "confirmation")
            ? "Your details were saved, but the confirmation email was not sent."
            : "Your waitlist entry was saved, but an admin notification email could not be sent.",
        details: failureMessages,
      });
    }

    return NextResponse.json({ success: true, emailSent: true });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return NextResponse.json({ error: "Email already used." }, { status: 409 });
    }

    return NextResponse.json(
      { error: "Waitlist storage is not configured yet." },
      { status: 500 },
    );
  }
}
