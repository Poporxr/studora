type SubmissionReviewEmailInput = {
  courseCode: string;
  recipientEmail: string;
  recipientName: string;
  reason?: string;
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
      "RESEND_FROM_EMAIL is using the resend.dev test domain. Verify a sending domain in Resend before sending submission review emails to user addresses.",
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

async function sendSubmissionReviewEmail({
  courseCode,
  recipientEmail,
  recipientName,
  reason,
  submissionTitle,
  subject,
  variant,
}: SubmissionReviewEmailInput & {
  subject: string;
  variant: "approved" | "rejected";
}) {
  if (!resendApiKey || !resendFromEmail) {
    throw new Error("Submission review email env vars are missing.");
  }

  assertResendRecipientAllowed(recipientEmail);

  const safeCourseCode = escapeHtml(courseCode);
  const safeName = escapeHtml(recipientName);
  const safeReason = reason ? escapeHtml(reason) : "";
  const safeSubmissionTitle = escapeHtml(submissionTitle);
  const isApproved = variant === "approved";

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${resendApiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: resendFromEmail,
      to: [recipientEmail],
      reply_to: replyToEmail ? [replyToEmail] : undefined,
      subject,
      html: `
        <div style="margin:0;background:#f8fafc;padding:32px 16px;font-family:Inter,'Plus Jakarta Sans',Arial,sans-serif;color:#0f172a;">
          <div style="margin:0 auto;max-width:580px;overflow:hidden;border:1px solid #e2e8f0;border-radius:24px;background:#ffffff;box-shadow:0 18px 44px rgba(15,23,42,0.08);">
            <div style="height:6px;background:${isApproved ? "#10b981" : "#f43f5e"};"></div>
            <div style="padding:34px 28px;">
              <div style="display:inline-block;border:1px solid ${isApproved ? "#a7f3d0" : "#fecdd3"};border-radius:999px;background:${isApproved ? "#ecfdf5" : "#fff1f2"};padding:7px 12px;font-size:11px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:${isApproved ? "#047857" : "#be123c"};">
                Submission ${isApproved ? "Approved" : "Rejected"}
              </div>
              <h1 style="margin:18px 0 0;font-size:26px;line-height:1.2;letter-spacing:-0.04em;color:#0f172a;">
                ${isApproved ? "Your resource submission was approved." : "Your resource submission was rejected."}
              </h1>
              <p style="margin:16px 0 0;font-size:15px;line-height:1.75;color:#475569;">
                Hi ${safeName}, your submission <strong>${safeSubmissionTitle}</strong>${safeCourseCode ? ` for <strong>${safeCourseCode}</strong>` : ""} has been reviewed by an admin.
              </p>
              ${
                isApproved
                  ? `<p style="margin:18px 0 0;font-size:14px;line-height:1.75;color:#475569;">It is now approved and can be made available in the resource library.</p>`
                  : `<div style="margin-top:22px;border:1px solid #fecdd3;border-radius:18px;background:#fff1f2;padding:18px;">
                      <p style="margin:0 0 8px;font-size:12px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#be123c;">Reason</p>
                      <p style="margin:0;font-size:14px;line-height:1.75;color:#881337;">${safeReason}</p>
                    </div>`
              }
              <p style="margin:24px 0 0;font-size:13px;line-height:1.7;color:#64748b;">
                You can check your Studora dashboard for updates.
              </p>
            </div>
          </div>
        </div>
      `,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(
      `Resend submission review email failed with status ${response.status}: ${errorText}`,
    );
  }
}

export function sendSubmissionApprovedEmail(input: SubmissionReviewEmailInput) {
  return sendSubmissionReviewEmail({
    ...input,
    subject: "Your Studora submission was approved",
    variant: "approved",
  });
}

export function sendSubmissionRejectedEmail(
  input: SubmissionReviewEmailInput & { reason: string },
) {
  return sendSubmissionReviewEmail({
    ...input,
    subject: "Your Studora submission was rejected",
    variant: "rejected",
  });
}
