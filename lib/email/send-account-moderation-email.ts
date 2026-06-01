type AccountModerationKind = "deactivated" | "suspended" | "verification-revoked";

type AccountModerationEmailInput = {
  kind: AccountModerationKind;
  reason: string;
  recipientEmail: string;
  recipientName: string;
};

const adminEmail = process.env.ADMIN_EMAIL;
const resendApiKey = process.env.RESEND_API_KEY;
const resendFromEmail = process.env.RESEND_FROM_EMAIL;
const replyToEmail = process.env.REPLY_TO;

function getGuidelinesUrl() {
  const baseUrl =
    process.env.NEXT_PUBLIC_APP_URL ??
    process.env.APP_URL ??
    "https://studora.com.ng";

  return new URL("/community-guidelines", baseUrl).toString();
}

function usesResendDevSender() {
  return resendFromEmail?.includes("resend.dev") ?? false;
}

function assertResendRecipientAllowed(recipientEmail: string) {
  if (!usesResendDevSender()) {
    return;
  }

  if (!adminEmail) {
    throw new Error(
      "RESEND_FROM_EMAIL is using the resend.dev test domain. Verify a sending domain in Resend before sending moderation emails to user addresses.",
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

function getCopy(kind: AccountModerationKind) {
  if (kind === "suspended") {
    return {
      badge: "Account suspended",
      subject: "Your Studora account has been suspended",
      title: "Your account access has been suspended.",
      intro:
        "An admin suspended your Studora account after reviewing activity that violated the community guidelines.",
    };
  }

  if (kind === "deactivated") {
    return {
      badge: "Account deactivated",
      subject: "Your Studora account has been deactivated",
      title: "Your account has been deactivated.",
      intro:
        "An admin deactivated your Studora account after reviewing activity that violated the community guidelines.",
    };
  }

  return {
    badge: "Verification revoked",
    subject: "Your Studora verification has been revoked",
    title: "Your verified badge has been removed.",
    intro:
      "An admin removed your Studora verification after reviewing activity that violated the verification and community guidelines.",
  };
}

export async function sendAccountModerationEmail({
  kind,
  reason,
  recipientEmail,
  recipientName,
}: AccountModerationEmailInput) {
  if (!resendApiKey || !resendFromEmail) {
    throw new Error("Account moderation email env vars are missing.");
  }

  assertResendRecipientAllowed(recipientEmail);

  const copy = getCopy(kind);
  const guidelinesUrl = getGuidelinesUrl();
  const safeName = escapeHtml(recipientName);
  const safeReason = escapeHtml(reason);
  const safeGuidelinesUrl = escapeHtml(guidelinesUrl);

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
          <div style="margin:0 auto;max-width:580px;overflow:hidden;border:1px solid #fecdd3;border-radius:24px;background:#ffffff;box-shadow:0 18px 44px rgba(15,23,42,0.08);">
            <div style="height:6px;background:#f43f5e;"></div>
            <div style="padding:34px 28px;">
              <div style="display:inline-block;border:1px solid #fecdd3;border-radius:999px;background:#fff1f2;padding:7px 12px;font-size:11px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:#be123c;">
                ${escapeHtml(copy.badge)}
              </div>
              <h1 style="margin:18px 0 0;font-size:26px;line-height:1.2;letter-spacing:-0.04em;color:#0f172a;">
                ${escapeHtml(copy.title)}
              </h1>
              <p style="margin:16px 0 0;font-size:15px;line-height:1.75;color:#475569;">
                Hi ${safeName}, ${escapeHtml(copy.intro)}
              </p>
              <div style="margin-top:22px;border:1px solid #fecdd3;border-radius:18px;background:#fff1f2;padding:18px;">
                <p style="margin:0 0 8px;font-size:12px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#be123c;">What was violated</p>
                <p style="margin:0;font-size:14px;line-height:1.75;color:#881337;">${safeReason}</p>
              </div>
              <p style="margin:22px 0 0;font-size:14px;line-height:1.75;color:#475569;">
                Review the Studora Community Guidelines here:
                <a href="${safeGuidelinesUrl}" style="color:#2563eb;font-weight:700;text-decoration:none;">${safeGuidelinesUrl}</a>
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
      `Resend account moderation email failed with status ${response.status}: ${errorText}`,
    );
  }
}
