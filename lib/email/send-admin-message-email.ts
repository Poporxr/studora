type AdminMessageEmailInput = {
  actionUrl?: string | null;
  body: string;
  recipientEmail: string;
  recipientName?: string | null;
  title: string;
  type: string;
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
      "RESEND_FROM_EMAIL is using the resend.dev test domain. Verify a sending domain in Resend before sending admin message emails to user addresses.",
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

function formatType(value: string) {
  return value
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function getAbsoluteActionUrl(actionUrl: string | null | undefined) {
  if (!actionUrl) {
    return null;
  }

  if (actionUrl.startsWith("https://")) {
    return actionUrl;
  }

  const baseUrl =
    process.env.NEXT_PUBLIC_APP_URL ??
    process.env.APP_URL ??
    "https://studora.com.ng";

  return new URL(actionUrl, baseUrl).toString();
}

export async function sendAdminMessageEmail({
  actionUrl,
  body,
  recipientEmail,
  recipientName,
  title,
  type,
}: AdminMessageEmailInput) {
  if (!resendApiKey || !resendFromEmail) {
    throw new Error("Admin message email env vars are missing.");
  }

  assertResendRecipientAllowed(recipientEmail);

  const safeName = escapeHtml(recipientName || "there");
  const safeTitle = escapeHtml(title);
  const safeBody = escapeHtml(body).replaceAll("\n", "<br />");
  const safeType = escapeHtml(formatType(type));
  const absoluteActionUrl = getAbsoluteActionUrl(actionUrl);

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${resendApiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: resendFromEmail,
      html: `
        <div style="margin:0;background:#f8fafc;padding:32px 16px;font-family:Inter,'Plus Jakarta Sans',Arial,sans-serif;color:#0f172a;">
          <div style="margin:0 auto;max-width:600px;overflow:hidden;border:1px solid #dbeafe;border-radius:24px;background:#ffffff;box-shadow:0 18px 44px rgba(15,23,42,0.08);">
            <div style="height:6px;background:#4f46e5;"></div>
            <div style="padding:34px 28px;">
              <div style="display:inline-block;border:1px solid #c7d2fe;border-radius:999px;background:#eef2ff;padding:7px 12px;font-size:11px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:#4338ca;">
                ${safeType}
              </div>
              <h1 style="margin:18px 0 0;font-size:26px;line-height:1.2;letter-spacing:-0.04em;color:#0f172a;">
                ${safeTitle}
              </h1>
              <p style="margin:16px 0 0;font-size:15px;line-height:1.75;color:#475569;">
                Hi ${safeName},
              </p>
              <p style="margin:12px 0 0;font-size:15px;line-height:1.75;color:#475569;">
                ${safeBody}
              </p>
              ${
                absoluteActionUrl
                  ? `<p style="margin:24px 0 0;">
                      <a href="${escapeHtml(absoluteActionUrl)}" style="display:inline-block;border-radius:12px;background:#4f46e5;padding:12px 16px;font-size:14px;font-weight:700;color:#ffffff;text-decoration:none;">Open Studora</a>
                    </p>`
                  : ""
              }
            </div>
          </div>
        </div>
      `,
      reply_to: replyToEmail ? [replyToEmail] : undefined,
      subject: title,
      to: [recipientEmail],
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(
      `Resend admin message email failed with status ${response.status}: ${errorText}`,
    );
  }
}
