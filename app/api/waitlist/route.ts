import { NextResponse } from "next/server";

import {
  sendWaitlistAdminNotificationEmail,
  sendWaitlistConfirmationEmail,
} from "@/lib/email/send-waitlist-confirmation";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

type WaitlistPayload = {
  email?: string;
  matricNo?: string;
  department?: string;
};

type RejectedEmailResult = PromiseRejectedResult & {
  reason?: Error | string;
};

function normalize(value: string | undefined) {
  return value?.trim() ?? "";
}

function resolveWaitlistErrorMessage(error: {
  code?: string;
  message?: string;
} | null) {
  if (!error) {
    return "Could not save your waitlist entry.";
  }

  if (error.code === "42P01") {
    return "Waitlist storage is connected, but the waitlist_signups table has not been created yet.";
  }

  if (error.code === "23505") {
    return "This email is already on the waitlist.";
  }

  return error.message?.trim() || "Could not save your waitlist entry.";
}

export async function POST(request: Request) {
  let payload: WaitlistPayload;

  try {
    payload = (await request.json()) as WaitlistPayload;
  } catch {
    return NextResponse.json(
      { error: "Invalid request body." },
      { status: 400 },
    );
  }

  const email = normalize(payload.email).toLowerCase();
  const matricNo = normalize(payload.matricNo);
  const department = normalize(payload.department);

  if (!email || !matricNo || !department) {
    return NextResponse.json(
      { error: "Email, matric number, and department are required." },
      { status: 400 },
    );
  }

  if (!email.includes("@")) {
    return NextResponse.json(
      { error: "Enter a valid email address." },
      { status: 400 },
    );
  }

  try {
    const supabase = getSupabaseAdmin();

    const { error } = await supabase.from("waitlist_signups").upsert(
      {
        email,
        matric_no: matricNo,
        department,
        source: "waitlist_page",
        newsletter_opt_in: true,
      },
      {
        onConflict: "email",
      },
    );

    if (error) {
      return NextResponse.json(
        { error: resolveWaitlistErrorMessage(error) },
        { status: 500 },
      );
    }

    const emailResults = await Promise.allSettled([
      sendWaitlistConfirmationEmail({
        email,
        matricNo,
        department,
      }),
      sendWaitlistAdminNotificationEmail({
        email,
        matricNo,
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
            ? "Your waitlist entry was saved, but the user confirmation email could not be sent. If you are using Resend's resend.dev sender, verify a sending domain and switch RESEND_FROM_EMAIL to that domain."
            : "Your waitlist entry was saved, but an admin notification email could not be sent.",
        details: failureMessages,
      });
    }

    return NextResponse.json({ success: true, emailSent: true });
  } catch {
    return NextResponse.json(
      { error: "Waitlist storage is not configured yet." },
      { status: 500 },
    );
  }
}
