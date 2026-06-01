type ResourceReportStatusEmailInput = {
  recipientEmail: string;
  recipientName: string;
  resourceTitle: string;
  status: "resolved" | "dismissed";
  resolutionNote: string;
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
      "RESEND_FROM_EMAIL is using the resend.dev test domain. Verify a sending domain in Resend before sending resource report emails to user addresses.",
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

function getCopy(status: "resolved" | "dismissed") {
  if (status === "resolved") {
    return {
      badge: "Report resolved",
      subject: "Your resource report has been resolved",
      title: "Your report was reviewed.",
      intro:
        "Thank you for reporting this resource. Our moderation team has reviewed your report and taken appropriate action.",
      badgeColor: "#10b981",
      badgeBorder: "#d1fae5",
      badgeBg: "#ecfdf5",
      headerColor: "#10b981",
    };
  }

  return {
    badge: "Report dismissed",
    subject: "Your resource report has been closed",
    title: "Your report was reviewed.",
    intro:
      "Thank you for reporting this resource. Our moderation team has reviewed your report and determined it does not violate our community guidelines.",
    badgeColor: "#6b7280",
    badgeBorder: "#e5e7eb",
    badgeBg: "#f9fafb",
    headerColor: "#6b7280",
  };
}

export async function sendResourceReportStatusEmail({
  recipientEmail,
  recipientName,
  resourceTitle,
  status,
  resolutionNote,
}: ResourceReportStatusEmailInput) {
  if (!resendApiKey || !resendFromEmail) {
    throw new Error("Resource report status email env vars are missing.");
  }

  assertResendRecipientAllowed(recipientEmail);

  const copy = getCopy(status);
  const safeName = escapeHtml(recipientName);
  const safeResourceTitle = escapeHtml(resourceTitle);
  const safeResolutionNote = escapeHtml(resolutionNote);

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
      subject: copy.subject,
      html: `
        <div style="margin:0;background:#f8fafc;padding:32px 16px;font-family:Inter,'Plus Jakarta Sans',Arial,sans-serif;color:#0f172a;">
          <div style="margin:0 auto;max-width:580px;overflow:hidden;border:1px solid ${copy.badgeBorder};border-radius:24px;background:#ffffff;box-shadow:0 18px 44px rgba(15,23,42,0.08);">
            <div style="height:6px;background:${copy.headerColor};"></div>
            <div style="padding:34px 28px;">
              <div style="display:inline-block;border:1px solid ${copy.badgeBorder};border-radius:999px;background:${copy.badgeBg};padding:7px 12px;font-size:11px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:${copy.badgeColor};">
                ${copy.badge}
              </div>
              <h1 style="margin:18px 0 0;font-size:26px;line-height:1.2;letter-spacing:-0.04em;color:#0f172a;">
                ${copy.title}
              </h1>
              <p style="margin:16px 0 0;font-size:15px;line-height:1.75;color:#475569;">
                Hi ${safeName}, ${copy.intro}
              </p>
              <div style="margin-top:22px;border:1px solid ${copy.badgeBorder};border-radius:18px;background:${copy.badgeBg};padding:18px;">
                <p style="margin:0 0 8px;font-size:12px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:${copy.badgeColor};">Reported Resource</p>
                <p style="margin:0;font-size:14px;line-height:1.75;color:#334155;font-weight:600;">${safeResourceTitle}</p>
              </div>
              <div style="margin-top:18px;border:1px solid #e2e8f0;border-radius:18px;background:#f8fafc;padding:18px;">
                <p style="margin:0 0 8px;font-size:12px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#64748b;">Moderation Note</p>
                <p style="margin:0;font-size:14px;line-height:1.75;color:#475569;">${safeResolutionNote}</p>
              </div>
              <p style="margin:22px 0 0;font-size:14px;line-height:1.75;color:#475569;">
                If you have further concerns, please contact our support team.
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
      `Resend resource report status email failed with status ${response.status}: ${errorText}`,
    );
  }
}
