type ResourceSubmissionReceivedEmailInput = {
  category: string;
  courseCode: string;
  recipientEmail: string;
  recipientName: string;
  submissionTitle: string;
};

const adminEmail = process.env.ADMIN_EMAIL;
const resendApiKey = process.env.RESEND_API_KEY;
const resendFromEmail = process.env.RESEND_FROM_EMAIL;
const replyToEmail = process.env.REPLY_TO;

function usesResendDevSender() {
  return resendFromEmail?.includes("resend.dev") ?? false;
}

function assertResendRecipientAllowed(recipientEmail: string) {
  if (!usesResendDevSender()) {
    return;
  }

  if (!adminEmail) {
    throw new Error(
      "RESEND_FROM_EMAIL is using the resend.dev test domain. Verify a sending domain in Resend before sending resource upload emails to user addresses.",
    );
  }

  if (recipientEmail.toLowerCase() !== adminEmail.toLowerCase()) {
    throw new Error(
      "RESEND_FROM_EMAIL is using the resend.dev test domain. Resend will only deliver test emails to your own verified address until you verify a sending domain.",
    );
  }
}

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export async function sendResourceSubmissionReceivedEmail({
  category,
  courseCode,
  recipientEmail,
  recipientName,
  submissionTitle,
}: ResourceSubmissionReceivedEmailInput) {
  if (!resendApiKey || !resendFromEmail) {
    throw new Error("Resource upload email env vars are missing.");
  }

  assertResendRecipientAllowed(recipientEmail);

  const safeCategory = escapeHtml(category);
  const safeCourseCode = escapeHtml(courseCode);
  const safeName = escapeHtml(recipientName);
  const safeSubmissionTitle = escapeHtml(submissionTitle);

  const response = await fetch("https://api.resend.com/emails", {
    body: JSON.stringify({
      from: resendFromEmail,
      html: `
        <div style="margin:0;background:#f8fafc;padding:32px 16px;font-family:Inter,'Plus Jakarta Sans',Arial,sans-serif;color:#0f172a;">
          <div style="margin:0 auto;max-width:580px;overflow:hidden;border:1px solid #e2e8f0;border-radius:24px;background:#ffffff;box-shadow:0 18px 44px rgba(15,23,42,0.08);">
            <div style="height:6px;background:#4f46e5;"></div>
            <div style="padding:34px 28px;">
              <div style="display:inline-block;border:1px solid #c7d2fe;border-radius:999px;background:#eef2ff;padding:7px 12px;font-size:11px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:#4338ca;">
                Upload received
              </div>
              <h1 style="margin:18px 0 0;font-size:26px;line-height:1.2;letter-spacing:-0.04em;color:#0f172a;">
                Your resource is now waiting for review.
              </h1>
              <p style="margin:16px 0 0;font-size:15px;line-height:1.75;color:#475569;">
                Hi ${safeName}, we received <strong>${safeSubmissionTitle}</strong>${safeCourseCode ? ` for <strong>${safeCourseCode}</strong>` : ""}.
              </p>
              <div style="margin-top:22px;border:1px solid #e2e8f0;border-radius:18px;background:#f8fafc;padding:18px;">
                <p style="margin:0 0 8px;font-size:12px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#64748b;">Category</p>
                <p style="margin:0;font-size:14px;line-height:1.75;color:#334155;">${safeCategory}</p>
              </div>
              <p style="margin:24px 0 0;font-size:13px;line-height:1.7;color:#64748b;">
                An admin will review it before it appears in Studora resources. You will get another email when it is approved or rejected.
              </p>
            </div>
          </div>
        </div>
      `,
      reply_to: replyToEmail ? [replyToEmail] : undefined,
      subject: "Your Studora resource upload was received",
      to: [recipientEmail],
    }),
    headers: {
      Authorization: `Bearer ${resendApiKey}`,
      "Content-Type": "application/json",
    },
    method: "POST",
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(
      `Resend resource upload email failed with status ${response.status}: ${errorText}`,
    );
  }
}
